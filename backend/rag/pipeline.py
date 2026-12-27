"""Master end-to-end Healthcare RAG pipeline orchestrator.

Integrates retrieval, answer generation, claim decomposition,
consistency analysis, DBN risk estimation, adaptive correction, and re-verification.
"""

from __future__ import annotations

from typing import Dict, List, Optional

from config import (
    DOCUMENTS_DIR,
    FAISS_INDEX_FILE,
    HIGH_RISK_THRESHOLD,
    LOW_RISK_THRESHOLD,
    METADATA_FILE,
    TOP_K,
)
from correction.verification import AdaptiveCorrectionManager
from dbn.inference import DBNInferenceEngine
from hallucination.detector import HallucinationDetector
from rag.chunker import SemanticChunker
from rag.document_loader import DocumentLoader
from rag.embeddings import EmbeddingEngine
from rag.generator import AnswerGenerator
from rag.retriever import HealthcareRetriever
from rag.vector_store import VectorStore
from utils.logging_config import get_logger

logger = get_logger(__name__)


class HealthcareRAGPipeline:
    """Orchestrates the entire evidence-grounded QA workflow."""

    def __init__(self):
        logger.info("Initializing Healthcare RAG Pipeline components...")
        self.embedding_engine = EmbeddingEngine()
        self.vector_store = VectorStore()
        
        # Load or initialize FAISS index
        if not self.vector_store.load(FAISS_INDEX_FILE, METADATA_FILE):
            logger.info("FAISS index not found on disk. Initiating first-time document ingestion...")
            self.ingest_documents()

        self.retriever = HealthcareRetriever(
            embedding_engine=self.embedding_engine,
            vector_store=self.vector_store,
            top_k=TOP_K
        )
        self.generator = AnswerGenerator()
        self.detector = HallucinationDetector(self.embedding_engine)
        self.dbn_engine = DBNInferenceEngine()
        self.correction_manager = AdaptiveCorrectionManager(
            retriever=self.retriever,
            detector=self.detector,
            dbn_engine=self.dbn_engine,
            generator=self.generator
        )
        logger.info("Healthcare RAG Pipeline initialized successfully.")

    def ingest_documents(self) -> int:
        """Runs the offline ingestion workflow: Documents -> Chunks -> Embeddings -> FAISS."""
        loader = DocumentLoader(DOCUMENTS_DIR)
        docs = loader.load_documents()
        if not docs:
            logger.warning("No documents found to ingest!")
            return 0

        chunker = SemanticChunker()
        chunks = chunker.chunk_all(docs)
        if not chunks:
            logger.warning("No chunks generated from documents!")
            return 0

        texts = [c.text for c in chunks]
        logger.info(f"Generating dense embeddings for {len(texts)} chunks...")
        embeddings = self.embedding_engine.embed_texts(texts)

        self.vector_store.build_from_chunks(chunks, embeddings)
        self.vector_store.save(FAISS_INDEX_FILE, METADATA_FILE)
        logger.info(f"Ingestion completed. {len(chunks)} chunks indexed into FAISS.")
        return len(chunks)

    def process_question(self, question: str, force_correction: bool = False) -> Dict:
        """Executes full clinical QA flow with DBN risk assessment and adaptive correction."""
        pipeline_status = []
        clean_q = question.strip()

        # Step 1: Query Received
        pipeline_status.append({"step": 1, "name": "Query Received", "status": "completed", "detail": f"Processed query: {clean_q}"})

        # Step 2: Retrieving Evidence
        pipeline_status.append({"step": 2, "name": "Retrieving Evidence", "status": "in_progress", "detail": "Querying FAISS vector index"})
        evidence = self.retriever.retrieve(clean_q, top_k=TOP_K)
        pipeline_status[-1]["status"] = "completed"
        pipeline_status[-1]["detail"] = f"Retrieved {len(evidence)} evidence chunks (Top score: {evidence[0].score if evidence else 0.0})"

        # Step 3: Generating Answer
        pipeline_status.append({"step": 3, "name": "Generating Answer", "status": "in_progress", "detail": "Grounding response on clinical context"})
        gen_res = self.generator.generate(clean_q, evidence)
        initial_answer = gen_res["answer"]
        pipeline_status[-1]["status"] = "completed"
        pipeline_status[-1]["detail"] = f"Generated candidate answer ({gen_res['provider']})"

        # Step 4: Checking Evidence Consistency
        pipeline_status.append({"step": 4, "name": "Checking Evidence Consistency", "status": "in_progress", "detail": "Extracting atomic claims & computing semantic alignment"})
        claims, features = self.detector.analyze(
            query=clean_q,
            answer_text=initial_answer,
            evidence=evidence,
            reported_confidence=gen_res.get("confidence")
        )
        pipeline_status[-1]["status"] = "completed"
        pipeline_status[-1]["detail"] = f"Decomposed into {len(claims)} claims ({features.num_supported_claims} supported, {features.num_unsupported_claims} unsupported)"

        # Step 5: Estimating Hallucination Risk
        pipeline_status.append({"step": 5, "name": "Estimating Hallucination Risk", "status": "in_progress", "detail": "Evaluating DBN prior, transition, and emission CPTs"})
        _, dbn_res = self.dbn_engine.filter_step(features, time_step=0)
        pipeline_status[-1]["status"] = "completed"
        pipeline_status[-1]["detail"] = f"Posterior Risk: {dbn_res.risk_probability} ({dbn_res.risk_level})"

        # Step 6: Making Decision
        decision = dbn_res.decision
        trigger_correction = (decision == "CORRECT") or force_correction

        pipeline_status.append({"step": 6, "name": "Making Decision", "status": "completed", "detail": f"Policy output: {decision}"})

        # Correction Branch
        if trigger_correction:
            # Step 7: Adaptive Correction
            pipeline_status.append({"step": 7, "name": "Adaptive Correction", "status": "in_progress", "detail": "Reformulating query and retrieving missing evidence"})
            correction_result = self.correction_manager.execute_correction(
                question=clean_q,
                initial_answer=initial_answer,
                initial_evidence=evidence,
                initial_claims=claims,
                initial_dbn_result=dbn_res,
                initial_features=features
            )
            pipeline_status[-1]["status"] = "completed"
            pipeline_status[-1]["detail"] = f"Reformulated queries: {len(correction_result.reformulated_queries)}, Added chunks: {len(correction_result.new_evidence_retrieved)}"

            # Step 8: Re-Verification
            pipeline_status.append({"step": 8, "name": "Re-Verification", "status": "completed", "detail": f"Verification status: {correction_result.correction_status} (Risk: {correction_result.risk_before_correction} -> {correction_result.risk_after_correction})"})

            # Step 9: Final Answer
            final_answer = correction_result.corrected_answer
            final_risk = correction_result.risk_after_correction
            final_level = correction_result.verified_dbn.get("risk_level", "MEDIUM")
            final_decision = "ACCEPTED_AFTER_CORRECTION" if correction_result.verification_passed else "CAUTION_REMAINING_RISK"
            pipeline_status.append({"step": 9, "name": "Final Answer", "status": "completed", "detail": "Verified answer delivered"})

            return {
                "question": clean_q,
                "answer": final_answer,
                "evidence": [e.to_dict() for e in evidence],
                "claims": [c.to_dict() for c in claims],
                "features": features.to_dict(),
                "risk_probability": final_risk,
                "risk_level": final_level,
                "decision": final_decision,
                "correction_triggered": True,
                "original_answer": initial_answer,
                "corrected_answer": final_answer,
                "risk_before_correction": correction_result.risk_before_correction,
                "risk_after_correction": correction_result.risk_after_correction,
                "verification": correction_result.to_dict(),
                "dbn": dbn_res.to_dict(),
                "pipeline_status": pipeline_status,
            }
        else:
            # Correction skipped
            pipeline_status.append({"step": 7, "name": "Adaptive Correction", "status": "skipped", "detail": "Risk within acceptable threshold; correction not required"})
            pipeline_status.append({"step": 8, "name": "Re-Verification", "status": "skipped", "detail": "First-pass evidence verification passed"})
            pipeline_status.append({"step": 9, "name": "Final Answer", "status": "completed", "detail": "Verified answer delivered"})

            return {
                "question": clean_q,
                "answer": initial_answer,
                "evidence": [e.to_dict() for e in evidence],
                "claims": [c.to_dict() for c in claims],
                "features": features.to_dict(),
                "risk_probability": dbn_res.risk_probability,
                "risk_level": dbn_res.risk_level,
                "decision": decision,
                "correction_triggered": False,
                "original_answer": None,
                "corrected_answer": None,
                "risk_before_correction": None,
                "risk_after_correction": None,
                "verification": None,
                "dbn": dbn_res.to_dict(),
                "pipeline_status": pipeline_status,
            }
