"""FastAPI API routes for the Healthcare RAG system.

Exposes REST endpoints for querying, retrieval, generation,
hallucination detection, adaptive correction, telemetry, and evaluation.

Supports two isolated execution pipelines:
1. Website-Based Pipeline ('web'): Retrieves live evidence from approved medical domains
   (WHO, MedlinePlus, NIH, NIDDK, NHS, PubMed) with an updated 2-TBN Dynamic Bayesian Network.
   Does NOT use any local FAISS index or local document chunks.
2. Legacy Local Pipeline ('local'): Uses local 30 clinical guideline chunks and FAISS index.
"""

from __future__ import annotations

from typing import Any, Dict, List, Optional, Union
from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, Field

from config import (
    DOCUMENTS_DIR,
    EMBEDDING_MODEL_NAME,
    FAISS_INDEX_FILE,
    HIGH_RISK_THRESHOLD,
    LLM_PROVIDER,
    LOW_RISK_THRESHOLD,
    RAG_PIPELINE_MODE,
    TOP_K,
    WEB_HIGH_RISK_THRESHOLD,
    WEB_LOW_RISK_THRESHOLD,
)
from evaluation.evaluator import PipelineEvaluator
from rag.pipeline import HealthcareRAGPipeline
from web_rag.pipeline import WebsiteHealthcareRAGPipeline
from web_rag.sources import APPROVED_MEDICAL_DOMAINS
from web_rag.cache import GLOBAL_WEB_CACHE
from utils.logging_config import get_logger

logger = get_logger(__name__)

router = APIRouter()

# Global pipeline references initialized on app startup
_LOCAL_PIPELINE: Optional[HealthcareRAGPipeline] = None
_WEB_PIPELINE: Optional[WebsiteHealthcareRAGPipeline] = None


def set_pipeline(
    local_pipeline: Optional[HealthcareRAGPipeline] = None,
    web_pipeline: Optional[WebsiteHealthcareRAGPipeline] = None
) -> None:
    """Sets global pipeline instances."""
    global _LOCAL_PIPELINE, _WEB_PIPELINE
    if local_pipeline is not None:
        _LOCAL_PIPELINE = local_pipeline
    if web_pipeline is not None:
        _WEB_PIPELINE = web_pipeline


def get_pipeline(mode: Optional[str] = None) -> Union[WebsiteHealthcareRAGPipeline, HealthcareRAGPipeline]:
    """Returns the requested pipeline or active default pipeline.
    
    Default is 'web' (WebsiteHealthcareRAGPipeline) as per project requirements,
    unless explicitly overridden by mode or RAG_PIPELINE_MODE environment variable.
    """
    selected_mode = (mode or RAG_PIPELINE_MODE or "web").lower().strip()

    if selected_mode == "local":
        if _LOCAL_PIPELINE is None:
            # Lazy initialize if needed
            logger.info("Initializing Local Healthcare RAG pipeline on demand...")
            set_pipeline(local_pipeline=HealthcareRAGPipeline())
        return _LOCAL_PIPELINE
    else:
        # Default: Web pipeline
        if _WEB_PIPELINE is None:
            logger.info("Initializing Website Healthcare RAG pipeline on demand...")
            set_pipeline(web_pipeline=WebsiteHealthcareRAGPipeline())
        return _WEB_PIPELINE


def get_web_pipeline() -> WebsiteHealthcareRAGPipeline:
    """Returns the dedicated website-based pipeline."""
    pipe = get_pipeline(mode="web")
    if not isinstance(pipe, WebsiteHealthcareRAGPipeline):
        raise HTTPException(status_code=500, detail="Web pipeline instance error.")
    return pipe


def get_local_pipeline() -> HealthcareRAGPipeline:
    """Returns the dedicated local FAISS-based pipeline."""
    pipe = get_pipeline(mode="local")
    if not isinstance(pipe, HealthcareRAGPipeline):
        raise HTTPException(status_code=500, detail="Local pipeline instance error.")
    return pipe


# ---------------------------------------------------------------------------
# Pydantic Request / Response Models
# ---------------------------------------------------------------------------
class AskRequest(BaseModel):
    question: str = Field(..., json_schema_extra={"example": "What are common symptoms of diabetes?"})
    force_correction: bool = Field(False, description="Force adaptive correction for demo/testing")
    pipeline_mode: Optional[str] = Field(None, description="Pipeline mode: 'web' (default, trusted medical websites) or 'local' (legacy local chunks)")


class RetrieveRequest(BaseModel):
    question: str = Field(..., json_schema_extra={"example": "What are common symptoms of diabetes?"})
    top_k: Optional[int] = Field(None, json_schema_extra={"example": 5})
    pipeline_mode: Optional[str] = Field(None, description="'web' or 'local'")


class GenerateRequest(BaseModel):
    question: str = Field(..., json_schema_extra={"example": "What are common symptoms of diabetes?"})
    context: List[Dict] = Field(..., description="List of evidence chunk or passage objects")


class DetectRequest(BaseModel):
    question: Optional[str] = Field("Clinical Query", json_schema_extra={"example": "What are common symptoms of diabetes?"})
    answer: str = Field(..., json_schema_extra={"example": "Diabetes causes polyuria, polydipsia, and fatigue."})
    evidence: List[Dict] = Field(..., description="Retrieved evidence chunks")
    pipeline_mode: Optional[str] = Field(None, description="'web' or 'local'")


class CorrectRequest(BaseModel):
    question: str = Field(..., json_schema_extra={"example": "What are common symptoms of diabetes?"})
    answer: str = Field(..., json_schema_extra={"example": "Diabetes causes polyuria, polydipsia, and rapid hair regeneration."})
    evidence: List[Dict] = Field(..., description="Initial retrieved evidence chunks")
    risk: float = Field(0.85, json_schema_extra={"example": 0.85})
    pipeline_mode: Optional[str] = Field(None, description="'web' or 'local'")


# ---------------------------------------------------------------------------
# Route Implementations
# ---------------------------------------------------------------------------
@router.get("/health")
def health_check():
    """Basic health check endpoint."""
    return {
        "status": "healthy",
        "service": "healthcare-rag-backend",
        "active_mode": RAG_PIPELINE_MODE,
        "approved_domains": sorted(list(APPROVED_MEDICAL_DOMAINS)),
    }


@router.get("/system-status")
def system_status():
    """Returns telemetry of both web-based and local subsystem components."""
    # Local telemetry
    doc_count = len(list(DOCUMENTS_DIR.glob("*.txt"))) + len(list(DOCUMENTS_DIR.glob("*.md")))
    local_vectors = 0
    if _LOCAL_PIPELINE is not None:
        local_vectors = _LOCAL_PIPELINE.vector_store.index.ntotal

    # Web telemetry
    web_pipe = _WEB_PIPELINE or get_web_pipeline()

    return {
        "backend": "online",
        "pipeline_mode": RAG_PIPELINE_MODE,
        "trusted_medical_web": {
            "status": "active",
            "approved_domains": sorted(list(APPROVED_MEDICAL_DOMAINS)),
            "cache_entries": GLOBAL_WEB_CACHE.size(),
            "low_threshold": WEB_LOW_RISK_THRESHOLD,
            "high_threshold": WEB_HIGH_RISK_THRESHOLD,
            "evidence_source": "Live official medical websites (WHO, MedlinePlus, NIH, NIDDK, NHS, PubMed)",
        },
        "knowledge_base": {
            "status": "ready" if doc_count > 0 else "empty",
            "document_count": doc_count,
            "path": str(DOCUMENTS_DIR),
        },
        "faiss": {
            "status": "indexed" if local_vectors > 0 else "standby",
            "total_vectors": local_vectors,
            "index_path": str(FAISS_INDEX_FILE),
            "isolated": True,
        },
        "embedding_model": {
            "status": "loaded",
            "model_name": EMBEDDING_MODEL_NAME,
        },
        "llm": {
            "provider": LLM_PROVIDER,
            "is_fallback": web_pipe.generator.primary_provider is None,
            "mode": "Active External LLM" if web_pipe.generator.primary_provider else "Offline Grounded Extractive Engine",
        },
        "dbn": {
            "status": "active",
            "states": web_pipe.dbn_model.states,
            "low_threshold": WEB_LOW_RISK_THRESHOLD,
            "high_threshold": WEB_HIGH_RISK_THRESHOLD,
            "model_version": "2.0-web-grounded",
            "provisional_status": "Provisional expert-designed prototype (uncalibrated on clinical trial data)",
        },
        "version": "2.0.0-web-rag"
    }


@router.post("/ask")
def ask_question(payload: AskRequest):
    """Full RAG pipeline with claim decomposition, DBN risk, and adaptive correction.
    
    Defaults to the trusted medical website pipeline ('web').
    Can be switched to legacy local chunks via payload.pipeline_mode='local'.
    """
    pipe = get_pipeline(mode=payload.pipeline_mode)
    clean_q = payload.question.strip()
    if not clean_q:
        raise HTTPException(status_code=400, detail="Question cannot be empty.")

    try:
        result = pipe.process_question(clean_q, force_correction=payload.force_correction)
        return result
    except Exception as exc:
        logger.error(f"Pipeline error for query '{clean_q}': {exc}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Pipeline execution error: {str(exc)}")


@router.post("/ask/web")
def ask_question_web(payload: AskRequest):
    """Explicitly executes the Trusted Medical Website-Based RAG pipeline."""
    pipe = get_web_pipeline()
    clean_q = payload.question.strip()
    if not clean_q:
        raise HTTPException(status_code=400, detail="Question cannot be empty.")

    try:
        return pipe.process_question(clean_q, force_correction=payload.force_correction)
    except Exception as exc:
        logger.error(f"Web pipeline error for query '{clean_q}': {exc}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Web pipeline execution error: {str(exc)}")


@router.post("/ask/local")
def ask_question_local(payload: AskRequest):
    """Explicitly executes the legacy local FAISS-based RAG pipeline."""
    pipe = get_local_pipeline()
    clean_q = payload.question.strip()
    if not clean_q:
        raise HTTPException(status_code=400, detail="Question cannot be empty.")

    try:
        return pipe.process_question(clean_q, force_correction=payload.force_correction)
    except Exception as exc:
        logger.error(f"Local pipeline error for query '{clean_q}': {exc}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Local pipeline execution error: {str(exc)}")


@router.post("/retrieve")
def retrieve_evidence(payload: RetrieveRequest):
    """Retrieves top-K evidence passages. Defaults to live website retrieval."""
    clean_q = payload.question.strip()
    if not clean_q:
        raise HTTPException(status_code=400, detail="Question cannot be empty.")

    k = payload.top_k or TOP_K
    pipe = get_pipeline(mode=payload.pipeline_mode)

    if isinstance(pipe, WebsiteHealthcareRAGPipeline):
        passages = pipe.retrieve_web_evidence(clean_q, top_k=k)
        return {
            "question": clean_q,
            "evidence": [p.to_dict() for p in passages],
            "total_retrieved": len(passages),
            "pipeline_mode": "web",
            "source_type": "trusted_medical_websites"
        }
    else:
        evidence = pipe.retriever.retrieve(clean_q, top_k=k)
        return {
            "question": clean_q,
            "evidence": [e.to_dict() for e in evidence],
            "total_retrieved": len(evidence),
            "pipeline_mode": "local",
            "source_type": "local_faiss_index"
        }


@router.post("/generate")
def generate_answer(payload: GenerateRequest):
    """Generates grounded answer from provided evidence context."""
    pipe = get_pipeline()
    from rag.retriever import RetrievedEvidence
    ev_objects = [
        RetrievedEvidence(
            rank=i+1,
            chunk_id=c.get("chunk_id", f"c_{i}"),
            document_id=c.get("document_id", "doc"),
            document_name=c.get("document_name", "Clinical Guideline"),
            title=c.get("title", "Clinical Guideline"),
            source=c.get("source", "Authoritative Source"),
            section=c.get("section", "Section"),
            text=c.get("text", ""),
            score=float(c.get("score", 0.8))
        )
        for i, c in enumerate(payload.context)
    ]
    gen_res = pipe.generator.generate(payload.question, ev_objects)
    return gen_res


@router.post("/detect")
def detect_hallucination(payload: DetectRequest):
    """Extracts claims and computes quantitative hallucination features."""
    pipe = get_pipeline(mode=payload.pipeline_mode)
    from rag.retriever import RetrievedEvidence

    if isinstance(pipe, WebsiteHealthcareRAGPipeline):
        from web_rag.passages import WebEvidencePassage
        passages = [
            WebEvidencePassage(
                rank=i+1,
                chunk_id=c.get("chunk_id", f"w_{i}"),
                document_id=c.get("document_id", "web_doc"),
                document_name=c.get("document_name", c.get("title", "Medical Web Page")),
                title=c.get("title", "Medical Web Page"),
                source=c.get("source", "Approved Domain"),
                section=c.get("section", "Overview"),
                text=c.get("text", ""),
                score=float(c.get("score", 0.8)),
                url=c.get("url", "https://who.int"),
                domain=c.get("domain", "who.int"),
                published_date=c.get("published_date"),
                retrieved_at=c.get("retrieved_at", ""),
                retrieval_status="SUCCESS"
            )
            for i, c in enumerate(payload.evidence)
        ]
        claims = pipe.claim_verifier.extract_claims(payload.answer)
        verified = pipe.claim_verifier.verify_claims(claims, passages)
        features = pipe.feature_extractor.extract_features(
            query=payload.question or "Clinical Query",
            evidence=passages,
            claims=verified,
            answer_text=payload.answer
        )
        _, dbn_res = pipe.dbn_engine.filter_step(features, time_step=0)
        return {
            "claims": [c.to_dict() for c in verified],
            "features": features.to_dict(),
            "dbn": dbn_res.to_dict()
        }
    else:
        ev_objects = [
            RetrievedEvidence(
                rank=i+1,
                chunk_id=c.get("chunk_id", f"c_{i}"),
                document_id=c.get("document_id", "doc"),
                document_name=c.get("document_name", "Clinical Guideline"),
                title=c.get("title", "Clinical Guideline"),
                source=c.get("source", "Authoritative Source"),
                section=c.get("section", "Section"),
                text=c.get("text", ""),
                score=float(c.get("score", 0.8))
            )
            for i, c in enumerate(payload.evidence)
        ]
        claims, features = pipe.detector.analyze(
            query=payload.question or "Clinical Query",
            answer_text=payload.answer,
            evidence=ev_objects
        )
        _, dbn_res = pipe.dbn_engine.filter_step(features, time_step=0)

        return {
            "claims": [c.to_dict() for c in claims],
            "features": features.to_dict(),
            "dbn": dbn_res.to_dict()
        }


@router.post("/correct")
def correct_answer(payload: CorrectRequest):
    """Executes adaptive correction loop on a candidate answer."""
    pipe = get_pipeline(mode=payload.pipeline_mode)

    if isinstance(pipe, WebsiteHealthcareRAGPipeline):
        from web_rag.passages import WebEvidencePassage
        passages = [
            WebEvidencePassage(
                rank=i+1,
                chunk_id=c.get("chunk_id", f"w_{i}"),
                document_id=c.get("document_id", "web_doc"),
                document_name=c.get("document_name", c.get("title", "Medical Web Page")),
                title=c.get("title", "Medical Web Page"),
                source=c.get("source", "Approved Domain"),
                section=c.get("section", "Overview"),
                text=c.get("text", ""),
                score=float(c.get("score", 0.8)),
                url=c.get("url", "https://who.int"),
                domain=c.get("domain", "who.int"),
                published_date=c.get("published_date"),
                retrieved_at=c.get("retrieved_at", ""),
                retrieval_status="SUCCESS"
            )
            for i, c in enumerate(payload.evidence)
        ]
        claims = pipe.claim_verifier.extract_claims(payload.answer)
        verified = pipe.claim_verifier.verify_claims(claims, passages)
        features = pipe.feature_extractor.extract_features(
            query=payload.question,
            evidence=passages,
            claims=verified,
            answer_text=payload.answer
        )
        _, dbn_res = pipe.dbn_engine.filter_step(features, time_step=0)
        correction_result = pipe.correction_manager.execute_correction(
            question=payload.question,
            initial_answer=payload.answer,
            initial_evidence=passages,
            initial_claims=verified,
            initial_dbn_result=dbn_res,
            initial_features=features
        )
        return correction_result.to_dict()
    else:
        from rag.retriever import RetrievedEvidence
        ev_objects = [
            RetrievedEvidence(
                rank=i+1,
                chunk_id=c.get("chunk_id", f"c_{i}"),
                document_id=c.get("document_id", "doc"),
                document_name=c.get("document_name", "Clinical Guideline"),
                title=c.get("title", "Clinical Guideline"),
                source=c.get("source", "Authoritative Source"),
                section=c.get("section", "Section"),
                text=c.get("text", ""),
                score=float(c.get("score", 0.8))
            )
            for i, c in enumerate(payload.evidence)
        ]
        claims, features = pipe.detector.analyze(
            query=payload.question,
            answer_text=payload.answer,
            evidence=ev_objects
        )
        _, dbn_res = pipe.dbn_engine.filter_step(features, time_step=0)
        correction_result = pipe.correction_manager.execute_correction(
            question=payload.question,
            initial_answer=payload.answer,
            initial_evidence=ev_objects,
            initial_claims=claims,
            initial_dbn_result=dbn_res,
            initial_features=features
        )
        return correction_result.to_dict()


@router.get("/evaluation")
def get_evaluation():
    """Returns evaluation benchmark metrics or 'not_evaluated'."""
    evaluator = PipelineEvaluator()
    return evaluator.get_status()


@router.post("/evaluation/run")
def run_evaluation():
    """Triggers real evaluation benchmark on the benchmark dataset."""
    pipe = get_pipeline(mode="local")
    evaluator = PipelineEvaluator(pipeline=pipe)
    return evaluator.run_benchmark()
