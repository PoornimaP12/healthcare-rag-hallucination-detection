"""High-level Hallucination Detector.

Coordinates atomic claim extraction, evidence alignment, and quantitative
feature extraction for clinical answer verification.
"""

from __future__ import annotations

from typing import Dict, List, Optional

from hallucination.claim_extractor import ClaimExtractor, ClinicalClaim
from hallucination.consistency import ConsistencyAnalyzer
from hallucination.features import FeatureExtractor, HallucinationFeatures
from rag.embeddings import EmbeddingEngine
from rag.retriever import RetrievedEvidence
from utils.logging_config import get_logger

logger = get_logger(__name__)


class HallucinationDetector:
    """End-to-end detector for clinical claims and consistency metrics."""

    def __init__(self, embedding_engine: EmbeddingEngine):
        self.embedding_engine = embedding_engine
        self.claim_extractor = ClaimExtractor()
        self.consistency_analyzer = ConsistencyAnalyzer(embedding_engine)
        self.feature_extractor = FeatureExtractor()

    def analyze(
        self,
        query: str,
        answer_text: str,
        evidence: List[RetrievedEvidence],
        reported_confidence: Optional[float] = None
    ) -> tuple[List[ClinicalClaim], HallucinationFeatures]:
        """Runs complete detection pipeline: claims -> consistency -> features."""
        # 1. Extract discrete clinical claims
        claims = self.claim_extractor.extract_claims(answer_text)

        # 2. Check semantic consistency against evidence
        verified_claims = self.consistency_analyzer.verify_claims(claims, evidence)

        # 3. Compute quantifiable features
        features = self.feature_extractor.extract_features(
            query=query,
            evidence=evidence,
            claims=verified_claims,
            answer_text=answer_text,
            reported_confidence=reported_confidence
        )

        return verified_claims, features
