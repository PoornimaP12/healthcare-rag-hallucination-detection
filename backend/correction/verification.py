"""Re-verification and adaptive correction controller.

Validates corrected candidate answers against expanded clinical evidence pools,
executes second-stage DBN risk estimation, and computes verification status.
"""

from __future__ import annotations

from dataclasses import dataclass, asdict
from typing import Dict, List, Optional

from correction.answer_correction import AnswerCorrector
from correction.query_reformulation import QueryReformulator
from dbn.inference import DBNInferenceEngine, DBNInferenceResult
from hallucination.claim_extractor import ClinicalClaim
from hallucination.detector import HallucinationDetector
from hallucination.features import HallucinationFeatures
from rag.generator import AnswerGenerator
from rag.retriever import HealthcareRetriever, RetrievedEvidence
from utils.logging_config import get_logger

logger = get_logger(__name__)


@dataclass
class CorrectionResult:
    """Audit payload containing complete correction trace and verification."""
    original_answer: str
    corrected_answer: str
    unsupported_claims_targeted: List[Dict]
    reformulated_queries: List[str]
    new_evidence_retrieved: List[Dict]
    combined_evidence_count: int
    risk_before_correction: float
    risk_after_correction: float
    risk_delta: float
    initial_dbn: Dict
    verified_dbn: Dict
    new_features: Dict
    verification_passed: bool
    correction_status: str  # "SUCCESS" | "PARTIAL" | "FAILED"

    def to_dict(self) -> Dict:
        return asdict(self)


class AdaptiveCorrectionManager:
    """Coordinates query reformulation, re-retrieval, correction, and re-verification."""

    def __init__(
        self,
        retriever: HealthcareRetriever,
        detector: HallucinationDetector,
        dbn_engine: DBNInferenceEngine,
        generator: Optional[AnswerGenerator] = None,
    ):
        self.retriever = retriever
        self.detector = detector
        self.dbn_engine = dbn_engine
        self.generator = generator or AnswerGenerator()
        self.reformulator = QueryReformulator()
        self.corrector = AnswerCorrector(self.generator)

    def execute_correction(
        self,
        question: str,
        initial_answer: str,
        initial_evidence: List[RetrievedEvidence],
        initial_claims: List[ClinicalClaim],
        initial_dbn_result: DBNInferenceResult,
        initial_features: HallucinationFeatures,
    ) -> CorrectionResult:
        """Executes full adaptive correction loop with empirical re-verification."""
        # 1. Identify unsupported or weak claims
        unsupported = [
            c for c in initial_claims
            if c.status in ("UNSUPPORTED", "WEAKLY_SUPPORTED")
        ]

        # 2. Reformulate queries
        reformulated_queries = self.reformulator.reformulate(question, unsupported)

        # 3. Re-retrieval
        new_evidence: List[RetrievedEvidence] = []
        seen_chunk_ids = {e.chunk_id for e in initial_evidence}

        for rq in reformulated_queries:
            chunks = self.retriever.retrieve(rq, top_k=3)
            for c in chunks:
                if c.chunk_id not in seen_chunk_ids:
                    seen_chunk_ids.add(c.chunk_id)
                    new_evidence.append(c)

        # Combine evidence
        combined_evidence = initial_evidence + new_evidence

        # 4. Generate corrected answer
        gen_res = self.corrector.correct_answer(
            question=question,
            original_answer=initial_answer,
            unsupported_claims=unsupported,
            combined_evidence=combined_evidence
        )
        corrected_answer = gen_res["answer"]

        # 5. Re-Verification: re-run claim extraction & consistency on corrected answer
        new_claims, new_features = self.detector.analyze(
            query=question,
            answer_text=corrected_answer,
            evidence=combined_evidence,
            reported_confidence=gen_res.get("confidence")
        )

        # 6. Second-stage DBN Risk Estimation (Time step t=1)
        # Sequence of observations: [initial_features, new_features]
        smoothed_results = self.dbn_engine.smooth_trajectory([initial_features, new_features])
        verified_dbn = smoothed_results[-1]

        risk_before = initial_dbn_result.risk_probability
        risk_after = verified_dbn.risk_probability
        risk_delta = round(risk_before - risk_after, 4)

        # 7. Evaluate Empirical Verification Status
        # Correction is SUCCESSFUL only if risk is reduced below high-risk threshold OR delta > 0.20
        if verified_dbn.risk_level == "LOW" or (verified_dbn.risk_level == "MEDIUM" and risk_delta > 0.15):
            correction_status = "SUCCESS"
            verification_passed = True
        elif risk_delta > 0.05:
            correction_status = "PARTIAL"
            verification_passed = False
        else:
            correction_status = "FAILED"
            verification_passed = False

        logger.info(
            f"Correction completed: Risk {risk_before} -> {risk_after} (Delta={risk_delta}) | Status={correction_status}"
        )

        return CorrectionResult(
            original_answer=initial_answer,
            corrected_answer=corrected_answer,
            unsupported_claims_targeted=[c.to_dict() for c in unsupported],
            reformulated_queries=reformulated_queries,
            new_evidence_retrieved=[e.to_dict() for e in new_evidence],
            combined_evidence_count=len(combined_evidence),
            risk_before_correction=risk_before,
            risk_after_correction=risk_after,
            risk_delta=risk_delta,
            initial_dbn=initial_dbn_result.to_dict(),
            verified_dbn=verified_dbn.to_dict(),
            new_features=new_features.to_dict(),
            verification_passed=verification_passed,
            correction_status=correction_status
        )
