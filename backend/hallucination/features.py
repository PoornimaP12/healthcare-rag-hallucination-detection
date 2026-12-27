"""Quantitative feature extraction for hallucination risk assessment.

Computes mathematically defensible, evidence-grounded metrics:
1. retrieval_quality: Normalized mean similarity of retrieved evidence.
2. context_quality: Relevance density and query term coverage in retrieved context.
3. answer_evidence_consistency: Mean semantic alignment of claims to evidence chunks.
4. unsupported_claim_ratio: Ratio of unsupported claims to total extracted claims.
5. llm_confidence: Model confidence or lexical certainty score.
"""

from __future__ import annotations

import re
from dataclasses import dataclass, asdict
from typing import Dict, List, Optional

import numpy as np

from hallucination.claim_extractor import ClinicalClaim
from rag.retriever import RetrievedEvidence
from utils.logging_config import get_logger

logger = get_logger(__name__)

# Clinical hedge/uncertainty words that indicate low lexical certainty
HEDGE_MARKERS = {
    "maybe", "perhaps", "possibly", "plausibly", "unclear", "uncertain",
    "might", "could", "doubtful", "supposedly", "purportedly", "inconclusive"
}


@dataclass
class HallucinationFeatures:
    """Structured feature vector fed into the Dynamic Bayesian Network."""
    retrieval_quality: float
    context_quality: float
    answer_evidence_consistency: float
    unsupported_claim_ratio: float
    llm_confidence: Optional[float]
    num_claims: int
    num_supported_claims: int
    num_weak_claims: int
    num_unsupported_claims: int

    def to_dict(self) -> Dict:
        return asdict(self)


class FeatureExtractor:
    """Computes genuine feature values from query, evidence, answer, and claims."""

    def compute_retrieval_quality(self, evidence: List[RetrievedEvidence]) -> float:
        """Computes retrieval quality based on top cosine similarity scores."""
        if not evidence:
            return 0.0

        scores = [e.score for e in evidence]
        mean_score = float(np.mean(scores))
        
        # Rescale bge / miniLM cosine score (typically 0.40 to 0.85) to [0.0, 1.0]
        # floor = 0.40, ceiling = 0.85
        normalized = (mean_score - 0.40) / (0.85 - 0.40)
        return float(np.clip(normalized, 0.0, 1.0))

    def compute_context_quality(self, query: str, evidence: List[RetrievedEvidence]) -> float:
        """Computes context density and clinical keyword coverage."""
        if not evidence or not query.strip():
            return 0.0

        # Extract content words from query (length >= 4, ignoring common stop words)
        stopwords = {
            "what", "which", "where", "when", "how", "who", "whom", "this",
            "that", "these", "those", "have", "has", "had", "does", "done",
            "common", "generally", "typically", "with", "from", "about"
        }
        tokens = re.findall(r"\b[a-zA-Z]{3,}\b", query.lower())
        content_tokens = [t for t in tokens if t not in stopwords]

        if not content_tokens:
            content_tokens = tokens or ["query"]

        combined_evidence = " ".join([e.text.lower() for e in evidence])
        covered_count = sum(1 for t in content_tokens if t in combined_evidence)
        coverage_ratio = covered_count / len(content_tokens)

        # Combine with top score
        top_score = max(e.score for e in evidence)
        norm_top_score = float(np.clip((top_score - 0.40) / (0.85 - 0.40), 0.0, 1.0))

        context_quality = 0.6 * coverage_ratio + 0.4 * norm_top_score
        return float(np.clip(context_quality, 0.0, 1.0))

    def compute_consistency(self, claims: List[ClinicalClaim]) -> float:
        """Computes mean semantic support across claims."""
        if not claims:
            return 0.50  # Neutral prior if no claims extracted

        scores = [c.support_score for c in claims]
        mean_support = float(np.mean(scores))
        # Rescale cosine score from [0.35, 0.80] -> [0.0, 1.0]
        normalized = (mean_support - 0.35) / (0.80 - 0.35)
        return float(np.clip(normalized, 0.0, 1.0))

    def compute_unsupported_ratio(self, claims: List[ClinicalClaim]) -> float:
        """Computes fraction of unsupported claims."""
        if not claims:
            return 0.0

        unsupported_count = sum(1 for c in claims if c.status == "UNSUPPORTED")
        return float(unsupported_count / len(claims))

    def compute_llm_confidence(self, answer_text: str, reported_confidence: Optional[float] = None) -> float:
        """Determines confidence score using reported value or lexical certainty analysis."""
        if reported_confidence is not None:
            return float(np.clip(reported_confidence, 0.0, 1.0))

        # Analyze lexical hedges
        tokens = re.findall(r"\b[a-zA-Z]+\b", answer_text.lower())
        if not tokens:
            return 0.70

        hedge_count = sum(1 for t in tokens if t in HEDGE_MARKERS)
        # Each hedge marker reduces confidence by 0.10 from base 0.90
        base_confidence = 0.90 - (hedge_count * 0.10)
        return float(np.clip(base_confidence, 0.30, 0.98))

    def extract_features(
        self,
        query: str,
        evidence: List[RetrievedEvidence],
        claims: List[ClinicalClaim],
        answer_text: str,
        reported_confidence: Optional[float] = None
    ) -> HallucinationFeatures:
        """Extracts the complete feature vector."""
        ret_qual = self.compute_retrieval_quality(evidence)
        ctx_qual = self.compute_context_quality(query, evidence)
        consistency = self.compute_consistency(claims)
        unsupported_ratio = self.compute_unsupported_ratio(claims)
        confidence = self.compute_llm_confidence(answer_text, reported_confidence)

        num_supp = sum(1 for c in claims if c.status == "SUPPORTED")
        num_weak = sum(1 for c in claims if c.status == "WEAKLY_SUPPORTED")
        num_unsupp = sum(1 for c in claims if c.status == "UNSUPPORTED")

        features = HallucinationFeatures(
            retrieval_quality=round(ret_qual, 4),
            context_quality=round(ctx_qual, 4),
            answer_evidence_consistency=round(consistency, 4),
            unsupported_claim_ratio=round(unsupported_ratio, 4),
            llm_confidence=round(confidence, 4),
            num_claims=len(claims),
            num_supported_claims=num_supp,
            num_weak_claims=num_weak,
            num_unsupported_claims=num_unsupp
        )

        logger.info(
            f"Extracted features: RetQual={features.retrieval_quality}, "
            f"CtxQual={features.context_quality}, Consistency={features.answer_evidence_consistency}, "
            f"UnsuppRatio={features.unsupported_claim_ratio}, Conf={features.llm_confidence}"
        )
        return features
