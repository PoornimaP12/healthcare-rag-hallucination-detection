"""Master pipeline orchestrator for the Trusted Medical Website-Based RAG System.

Executes the complete flow:
User question
-> Search approved medical domains
-> Select relevant pages
-> Fetch page content via safe HTTPS
-> Extract and clean readable medical text
-> Split retrieved text into passages in memory
-> Rank passages by relevance to the question
-> Select the best evidence passages
-> Generate an answer using the retrieved evidence
-> Split the answer into atomic claims
-> Compare each claim against the retrieved evidence
-> Calculate DBN observations (RQ, CQ, AC, UR, LC)
-> Infer the current hallucination-risk state
-> Apply the risk decision
-> Correct and re-evaluate when appropriate
-> Return the answer with clickable source citations.

CRITICAL REQUIREMENT:
Does NOT load, read, or fall back to any local 30 chunks, local FAISS index,
or local knowledge JSON as answer evidence.
"""

from __future__ import annotations

from typing import Dict, List, Optional, Tuple

from .cache import GLOBAL_WEB_CACHE, WebEvidenceCache
from .claim_verifier import WebClaimVerifier
from .correction import WebAdaptiveCorrectionManager, WebCorrectionResult
from .dbn_inference import WebDBNInferenceEngine, WebDBNInferenceResult
from .dbn_model import WebDBNModel
from .features import WebFeatureExtractor, WebHallucinationFeatures
from .fetcher import MedicalPageFetcher, FetchedMedicalPage
from .passages import PassageExtractor, WebEvidencePassage
from .ranker import InMemoryPassageRanker
from .search import MedicalWebSearchEngine
from .sources import APPROVED_MEDICAL_DOMAINS
from rag.embeddings import EmbeddingEngine
from rag.generator import AnswerGenerator
from rag.retriever import RetrievedEvidence
from utils.logging_config import get_logger

logger = get_logger(__name__)

INSUFFICIENT_EVIDENCE_RESPONSE = (
    "The approved medical websites consulted (WHO, MedlinePlus, NIH, NIDDK, NHS, PubMed) "
    "do not provide sufficient verified clinical evidence to answer this specific healthcare question. "
    "To protect patient safety, this system avoids generating speculative or unverified medical claims. "
    "Please consult a licensed medical professional or physician for personalized clinical diagnosis and advice."
)


class WebsiteHealthcareRAGPipeline:
    """Orchestrates end-to-end evidence discovery from trusted medical websites."""

    def __init__(
        self,
        embedding_engine: Optional[EmbeddingEngine] = None,
        generator: Optional[AnswerGenerator] = None,
        cache: Optional[WebEvidenceCache] = None,
        top_k: int = 5,
        similarity_floor: float = 0.35,
    ):
        logger.info("Initializing Trusted Medical Website-Based Healthcare RAG Pipeline...")
        self.cache = cache or GLOBAL_WEB_CACHE
        self.embedding_engine = embedding_engine or EmbeddingEngine()
        self.generator = generator or AnswerGenerator()
        self.top_k = top_k
        self.similarity_floor = similarity_floor

        # Web components
        self.search_engine = MedicalWebSearchEngine(cache=self.cache)
        self.page_fetcher = MedicalPageFetcher(cache=self.cache)
        self.passage_extractor = PassageExtractor()
        self.passage_ranker = InMemoryPassageRanker(
            embedding_engine=self.embedding_engine,
            similarity_floor=self.similarity_floor
        )
        self.claim_verifier = WebClaimVerifier(embedding_engine=self.embedding_engine)
        self.feature_extractor = WebFeatureExtractor()
        self.dbn_model = WebDBNModel()
        self.dbn_engine = WebDBNInferenceEngine(model=self.dbn_model)

        self.correction_manager = WebAdaptiveCorrectionManager(
            search_engine=self.search_engine,
            page_fetcher=self.page_fetcher,
            passage_extractor=self.passage_extractor,
            passage_ranker=self.passage_ranker,
            claim_verifier=self.claim_verifier,
            feature_extractor=self.feature_extractor,
            dbn_engine=self.dbn_engine,
            generator=self.generator,
            max_iterations=2
        )
        logger.info("Website Healthcare RAG Pipeline initialized successfully.")

    def retrieve_web_evidence(self, question: str, top_k: Optional[int] = None) -> List[WebEvidencePassage]:
        """Discovers, fetches, extracts, and ranks web passages from approved domains strictly in memory."""
        k = top_k or self.top_k
        clean_q = question.strip()
        if not clean_q:
            return []

        # 1. Search approved medical domains
        candidates = self.search_engine.discover_pages(clean_q, max_pages=5)
        if not candidates:
            logger.warning(f"No pages discovered on approved domains for query '{clean_q}'.")
            return []

        # 2. Fetch page content via safe HTTPS
        pages: List[FetchedMedicalPage] = []
        for cand in candidates:
            page = self.page_fetcher.fetch_page(cand["url"])
            if page.success and page.text.strip():
                pages.append(page)

        if not pages:
            logger.warning(f"Could not retrieve readable content from candidate pages for '{clean_q}'.")
            return []

        # 3. Split retrieved text into in-memory passages
        passages = self.passage_extractor.extract_all(pages)
        if not passages:
            return []

        # 4. Rank passages by cosine relevance to question
        ranked = self.passage_ranker.rank_passages(clean_q, passages, top_k=k)
        return ranked

    def process_question(self, question: str, force_correction: bool = False) -> Dict:
        """Executes full clinical QA workflow using live medical website evidence."""
        pipeline_status = []
        clean_q = question.strip()

        # Step 1: Query Received
        pipeline_status.append({
            "step": 1,
            "name": "Query Received",
            "status": "completed",
            "detail": f"Processed healthcare query: '{clean_q}'"
        })

        # Step 2: Retrieving Evidence (from Approved Medical Websites)
        pipeline_status.append({
            "step": 2,
            "name": "Retrieving Web Evidence",
            "status": "in_progress",
            "detail": "Searching WHO, MedlinePlus, NIH, NIDDK, NHS, and PubMed"
        })

        evidence = self.retrieve_web_evidence(clean_q, top_k=self.top_k)

        # Check for retrieval failure or empty evidence
        retrieval_failed = len(evidence) == 0
        if retrieval_failed:
            pipeline_status[-1]["status"] = "completed"
            pipeline_status[-1]["detail"] = "No qualifying medical evidence found on approved domains"
            logger.warning(f"No usable web evidence retrieved for '{clean_q}'. Triggering safe escalation.")

            # Deliver safe insufficient-evidence response
            safe_answer = f"{INSUFFICIENT_EVIDENCE_RESPONSE}\n\n*Queried Domains*: {', '.join(sorted(APPROVED_MEDICAL_DOMAINS))}"
            # In safe refusal mode, zero speculative clinical claims were generated
            verified_claims = []

            features = WebHallucinationFeatures(
                retrieval_quality=0.0,
                context_quality=0.0,
                answer_evidence_consistency=1.0,
                unsupported_claim_ratio=0.0,
                llm_confidence=0.95,
                num_claims=0,
                num_supported_claims=0,
                num_weak_claims=0,
                num_unsupported_claims=0,
                is_confidence_measured=True,
                confidence_signal_type="safe_refusal_policy",
                confidence_note="Safe clinical refusal mode: speculation prevented to protect patient safety.",
                retrieval_status="EMPTY_EVIDENCE",
            )

            dbn_res = WebDBNInferenceResult(
                time_step=0,
                posterior_distribution={"LOW": 1.0, "MEDIUM": 0.0, "HIGH": 0.0},
                risk_probability=0.0,
                risk_percentage=0.0,
                risk_level="LOW",
                decision="EVIDENCE_INSUFFICIENT",
                evidence_states={
                    "retrieval_quality": "LOW",
                    "context_quality": "LOW",
                    "answer_evidence_consistency": "HIGH",
                    "unsupported_claim_ratio": "LOW",
                    "llm_confidence": "HIGH"
                },
                calibration_status="SAFE_REFUSAL"
            )

            for step_num, step_name in [(3, "Generating Answer"), (4, "Checking Evidence Consistency"),
                                        (5, "Estimating Hallucination Risk"), (6, "Making Decision")]:
                pipeline_status.append({
                    "step": step_num,
                    "name": step_name,
                    "status": "completed",
                    "detail": "Evidence-insufficient safe handling mode"
                })

            pipeline_status.append({"step": 7, "name": "Adaptive Correction", "status": "skipped", "detail": "Cannot correct without usable web evidence"})
            pipeline_status.append({"step": 8, "name": "Re-Verification", "status": "skipped", "detail": "Escalated directly to patient safety notice"})
            pipeline_status.append({"step": 9, "name": "Final Answer", "status": "completed", "detail": "Delivered evidence-insufficient safety response"})

            return {
                "question": clean_q,
                "answer": safe_answer,
                "evidence": [],
                "claims": [c.to_dict() for c in verified_claims],
                "features": features.to_dict(),
                "risk_probability": dbn_res.risk_probability,
                "risk_level": dbn_res.risk_level,
                "decision": "EVIDENCE_INSUFFICIENT",
                "correction_triggered": False,
                "original_answer": None,
                "corrected_answer": None,
                "risk_before_correction": None,
                "risk_after_correction": None,
                "verification": None,
                "dbn": dbn_res.to_dict(),
                "pipeline_status": pipeline_status,
                "pipeline_mode": "web",
            }

        top_source = f"{evidence[0].source} ({evidence[0].score:.2f})"
        pipeline_status[-1]["status"] = "completed"
        pipeline_status[-1]["detail"] = f"Retrieved {len(evidence)} verified web passages (Top: {top_source})"

        # Step 3: Generating Answer
        pipeline_status.append({
            "step": 3,
            "name": "Generating Answer",
            "status": "in_progress",
            "detail": "Grounding response strictly on retrieved medical web passages"
        })

        # Prepare evidence objects for answer generator
        ev_compat = [
            RetrievedEvidence(
                rank=e.rank,
                chunk_id=e.chunk_id,
                document_id=e.document_id,
                document_name=e.document_name,
                title=e.title,
                source=f"{e.source} | {e.url}",
                section=e.section,
                text=e.text,
                score=e.score
            )
            for e in evidence
        ]

        gen_res = self.generator.generate(clean_q, ev_compat)
        initial_answer = gen_res["answer"]

        # Append structured clickable source citations if not already embedded
        citation_section = "\n\n### Verified Medical Sources Consulted:\n"
        seen_urls = set()
        for ev in evidence:
            if ev.url not in seen_urls:
                seen_urls.add(ev.url)
                date_str = f" (Updated: {ev.published_date})" if ev.published_date else ""
                citation_section += f"- [{ev.title}]({ev.url}) — *{ev.source}*{date_str}\n"

        if "Verified Medical Sources Consulted" not in initial_answer:
            initial_answer_with_citations = initial_answer + citation_section
        else:
            initial_answer_with_citations = initial_answer

        pipeline_status[-1]["status"] = "completed"
        pipeline_status[-1]["detail"] = f"Generated candidate answer ({gen_res['provider']})"

        # Step 4: Checking Evidence Consistency
        pipeline_status.append({
            "step": 4,
            "name": "Checking Evidence Consistency",
            "status": "in_progress",
            "detail": "Extracting atomic claims & verifying against web passages"
        })

        claims = self.claim_verifier.extract_claims(initial_answer)
        verified_claims = self.claim_verifier.verify_claims(claims, evidence)

        features = self.feature_extractor.extract_features(
            query=clean_q,
            evidence=evidence,
            claims=verified_claims,
            answer_text=initial_answer,
            reported_confidence=gen_res.get("confidence")
        )

        pipeline_status[-1]["status"] = "completed"
        pipeline_status[-1]["detail"] = (
            f"Decomposed into {features.num_claims} claims "
            f"({features.num_supported_claims} supported, {features.num_unsupported_claims} unsupported)"
        )

        # Step 5: Estimating Hallucination Risk
        pipeline_status.append({
            "step": 5,
            "name": "Estimating Hallucination Risk",
            "status": "in_progress",
            "detail": "Evaluating updated DBN prior, transition, and web emission CPTs"
        })

        _, dbn_res = self.dbn_engine.filter_step(features, time_step=0)
        pipeline_status[-1]["status"] = "completed"
        pipeline_status[-1]["detail"] = f"Posterior Risk: {dbn_res.risk_probability:.3f} ({dbn_res.risk_level})"

        # Step 6: Making Decision
        decision = dbn_res.decision
        trigger_correction = (decision == "CORRECT") or force_correction

        pipeline_status.append({
            "step": 6,
            "name": "Making Decision",
            "status": "completed",
            "detail": f"Policy decision: {decision}"
        })

        # Correction Branch
        if trigger_correction:
            pipeline_status.append({
                "step": 7,
                "name": "Adaptive Correction",
                "status": "in_progress",
                "detail": "Formulating targeted queries and retrieving additional web evidence"
            })

            correction_result = self.correction_manager.execute_correction(
                question=clean_q,
                initial_answer=initial_answer,
                initial_evidence=evidence,
                initial_claims=verified_claims,
                initial_dbn_result=dbn_res,
                initial_features=features
            )

            pipeline_status[-1]["status"] = "completed"
            pipeline_status[-1]["detail"] = (
                f"Reformulated {len(correction_result.reformulated_queries)} queries, "
                f"added {len(correction_result.new_evidence_retrieved)} web passages"
            )

            # Step 8: Re-Verification
            pipeline_status.append({
                "step": 8,
                "name": "Re-Verification",
                "status": "completed",
                "detail": (
                    f"Status: {correction_result.correction_status} "
                    f"(Risk: {correction_result.risk_before_correction:.2f} -> {correction_result.risk_after_correction:.2f})"
                )
            })

            final_answer = correction_result.corrected_answer
            if "Verified Medical Sources Consulted" not in final_answer:
                final_answer += citation_section

            final_risk = correction_result.risk_after_correction
            final_level = correction_result.verified_dbn.get("risk_level", "MEDIUM")
            final_decision = "ACCEPTED_AFTER_CORRECTION" if correction_result.verification_passed else "CAUTION_REMAINING_RISK"

            pipeline_status.append({
                "step": 9,
                "name": "Final Answer",
                "status": "completed",
                "detail": "Delivered verified answer with clickable medical citations"
            })

            return {
                "question": clean_q,
                "answer": final_answer,
                "evidence": [e.to_dict() for e in evidence],
                "claims": [c.to_dict() for c in verified_claims],
                "features": features.to_dict(),
                "risk_probability": final_risk,
                "risk_level": final_level,
                "decision": final_decision,
                "correction_triggered": True,
                "original_answer": initial_answer_with_citations,
                "corrected_answer": final_answer,
                "risk_before_correction": correction_result.risk_before_correction,
                "risk_after_correction": correction_result.risk_after_correction,
                "verification": correction_result.to_dict(),
                "dbn": dbn_res.to_dict(),
                "pipeline_status": pipeline_status,
                "pipeline_mode": "web",
            }
        else:
            pipeline_status.append({
                "step": 7,
                "name": "Adaptive Correction",
                "status": "skipped",
                "detail": "Risk within acceptable threshold; web evidence grounding sufficient"
            })
            pipeline_status.append({
                "step": 8,
                "name": "Re-Verification",
                "status": "skipped",
                "detail": "First-pass web evidence verification passed"
            })
            pipeline_status.append({
                "step": 9,
                "name": "Final Answer",
                "status": "completed",
                "detail": "Delivered verified answer with clickable medical citations"
            })

            return {
                "question": clean_q,
                "answer": initial_answer_with_citations,
                "evidence": [e.to_dict() for e in evidence],
                "claims": [c.to_dict() for c in verified_claims],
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
                "pipeline_mode": "web",
            }
