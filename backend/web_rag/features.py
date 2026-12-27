"""Quantitative feature extraction for web-grounded hallucination risk assessment.

Implements mathematically principled, well-documented definitions for the 5 DBN observations:
1. Retrieval Quality (RQ)
2. Context Quality (CQ)
3. Answer-Context Consistency (AC)
4. Unsupported Claim Ratio (UR)
5. LLM Confidence Signal (LC)

Provides transparent documentation of formulas, ranges, interpretations,
and missing-data handling. Rejects website reputation alone as proof of claim correctness.
"""

from __future__ import annotations

from dataclasses import dataclass, asdict
import re
from typing import Dict, List, Optional
import numpy as np

from .passages import WebEvidencePassage
from .sources import get_domain_profile
from hallucination.claim_extractor import ClinicalClaim
from utils.logging_config import get_logger

logger = get_logger(__name__)

# Clinical uncertainty markers for lexical certainty analysis
CLINICAL_HEDGE_WORDS = {
    "maybe", "perhaps", "possibly", "plausibly", "unclear", "uncertain",
    "might", "could", "doubtful", "supposedly", "purportedly", "inconclusive",
    "unconfirmed", "disputed", "equivocal", "tentative"
}


@dataclass
class WebHallucinationFeatures:
    """Structured feature payload for the Dynamic Bayesian Network."""
    retrieval_quality: float            # RQ: [0.0, 1.0]
    context_quality: float              # CQ: [0.0, 1.0]
    answer_evidence_consistency: float  # AC: [0.0, 1.0]
    unsupported_claim_ratio: float      # UR: [0.0, 1.0] (Inverted: high = high risk)
    llm_confidence: float               # LC: [0.0, 1.0]
    num_claims: int
    num_supported_claims: int
    num_weak_claims: int
    num_unsupported_claims: int
    # Confidence transparency metadata
    is_confidence_measured: bool = True
    confidence_signal_type: str = "lexical_certainty_hedging"
    confidence_note: str = "Measured via clinical lexical hedging analysis (not uncalibrated constant)."
    retrieval_status: str = "SUCCESS"  # "SUCCESS" | "EMPTY_EVIDENCE" | "RETRIEVAL_FAILURE"

    def to_dict(self) -> Dict:
        return asdict(self)


class WebFeatureExtractor:
    """Extracts genuine, quantitative feature values from web evidence and claims."""

    def compute_retrieval_quality(
        self,
        evidence: List[WebEvidencePassage],
        retrieval_failed: bool = False
    ) -> float:
        """Computes Retrieval Quality (RQ) based on top web passage similarity scores.
        
        Formula:
            Normalized combination of mean and top cosine similarity against query:
            RQ = 0.70 * norm(mean_score) + 0.30 * norm(top_score)
            where norm(s) = clip((s - 0.35) / (0.80 - 0.35), 0.0, 1.0).
            
        Missing Data / Failure Handling:
            If retrieval failed or 0 passages returned: RQ = 0.0 strictly.
        """
        if retrieval_failed or not evidence:
            return 0.0

        scores = [e.score for e in evidence]
        mean_score = float(np.mean(scores))
        top_score = float(max(scores))

        norm_mean = (mean_score - 0.35) / (0.80 - 0.35)
        norm_top = (top_score - 0.35) / (0.80 - 0.35)

        rq = 0.70 * norm_mean + 0.30 * norm_top
        return float(np.clip(rq, 0.0, 1.0))

    def compute_context_quality(
        self,
        query: str,
        evidence: List[WebEvidencePassage],
        retrieval_failed: bool = False
    ) -> float:
        """Computes Context Quality (CQ).
        
        Formula:
            Evaluates query medical concept coverage across retrieved passages,
            coupled with top passage strength and domain authority weighting:
            CQ = 0.50 * keyword_coverage + 0.30 * norm(top_score) + 0.20 * domain_weight
            
        Missing Data / Failure Handling:
            If retrieval failed or 0 passages returned: CQ = 0.0 strictly.
        """
        if retrieval_failed or not evidence or not query.strip():
            return 0.0

        stopwords = {
            "what", "which", "where", "when", "how", "who", "whom", "this",
            "that", "these", "those", "have", "has", "had", "does", "done",
            "common", "generally", "typically", "with", "from", "about", "are",
            "can", "for", "the", "and", "but", "not"
        }
        tokens = re.findall(r"\b[a-zA-Z]{3,}\b", query.lower())
        content_tokens = [t for t in tokens if t not in stopwords]
        if not content_tokens:
            content_tokens = tokens or ["medical"]

        combined_text = " ".join([e.text.lower() for e in evidence])
        covered_count = sum(1 for t in content_tokens if t in combined_text)
        coverage_ratio = covered_count / len(content_tokens)

        top_score = max(e.score for e in evidence)
        norm_top = float(np.clip((top_score - 0.35) / (0.80 - 0.35), 0.0, 1.0))

        # Domain authority factor (averaging verified source authority)
        domain_weights = []
        for e in evidence:
            prof = get_domain_profile(e.source)
            domain_weights.append(float(prof.get("authority_weight", 0.85)))
        mean_auth = float(np.mean(domain_weights)) if domain_weights else 0.85

        cq = 0.50 * coverage_ratio + 0.30 * norm_top + 0.20 * mean_auth
        return float(np.clip(cq, 0.0, 1.0))

    def compute_consistency(
        self,
        claims: List[ClinicalClaim],
        retrieval_failed: bool = False
    ) -> float:
        """Computes Answer-Context Consistency (AC).
        
        Formula:
            Mean semantic support across extracted claims:
            AC = clip((mean_support_score - 0.35) / (0.80 - 0.35), 0.0, 1.0).
            
        Missing Data / Failure Handling:
            If retrieval failed and an answer was generated: AC = 0.0 strictly.
            If no claims extracted from response: AC = 0.50 (neutral).
        """
        if retrieval_failed:
            return 0.0
        if not claims:
            return 0.50

        scores = [c.support_score for c in claims]
        mean_support = float(np.mean(scores))
        normalized = (mean_support - 0.35) / (0.80 - 0.35)
        return float(np.clip(normalized, 0.0, 1.0))

    def compute_unsupported_ratio(
        self,
        claims: List[ClinicalClaim],
        retrieval_failed: bool = False
    ) -> float:
        """Computes Unsupported Claim Ratio (UR).
        
        Formula:
            UR = (unsupported_claims + 0.5 * weakly_supported_claims) / total_claims.
            
        Missing Data / Failure Handling:
            If retrieval failed and claims exist: UR = 1.0 (all claims ungrounded).
            If no claims extracted: UR = 0.0.
        """
        if retrieval_failed and claims:
            return 1.0
        if not claims:
            return 0.0

        unsupported_count = sum(1 for c in claims if c.status == "UNSUPPORTED")
        weak_count = sum(1 for c in claims if c.status == "WEAKLY_SUPPORTED")
        ratio = (unsupported_count + 0.5 * weak_count) / len(claims)
        return float(np.clip(ratio, 0.0, 1.0))

    def compute_llm_confidence(
        self,
        answer_text: str,
        reported_confidence: Optional[float] = None
    ) -> Tuple[float, bool, str, str]:
        """Computes LLM Confidence Signal (LC) with explicit provenance tracking.
        
        Returns:
            Tuple of (confidence_value, is_measured, signal_type, explanation)
            
        Explicitly distinguishes between genuine lexical hedging measurement
        and configured or static fallback values.
        """
        if reported_confidence is not None and reported_confidence > 0.0:
            return (
                float(np.clip(reported_confidence, 0.0, 1.0)),
                True,
                "provider_reported",
                "Explicit model certainty reported by LLM provider endpoint."
            )

        # Lexical certainty analysis
        tokens = re.findall(r"\b[a-zA-Z]+\b", answer_text.lower())
        if not tokens:
            return (
                0.70,
                False,
                "provisional_default",
                "No clinical tokens detected; assigned provisional baseline confidence."
            )

        hedge_count = sum(1 for t in tokens if t in CLINICAL_HEDGE_WORDS)
        # Base confidence starts at 0.92, reduced by 0.12 per hedge marker
        measured_conf = 0.92 - (hedge_count * 0.12)
        final_val = float(np.clip(measured_conf, 0.25, 0.95))

        return (
            final_val,
            True,
            "lexical_certainty_hedging",
            f"Measured via lexical certainty analysis: {hedge_count} clinical hedge terms identified."
        )

    def extract_features(
        self,
        query: str,
        evidence: List[WebEvidencePassage],
        claims: List[ClinicalClaim],
        answer_text: str,
        reported_confidence: Optional[float] = None,
        retrieval_failed: bool = False
    ) -> WebHallucinationFeatures:
        """Extracts complete feature vector for DBN risk assessment."""
        rq = self.compute_retrieval_quality(evidence, retrieval_failed=retrieval_failed)
        cq = self.compute_context_quality(query, evidence, retrieval_failed=retrieval_failed)
        ac = self.compute_consistency(claims, retrieval_failed=retrieval_failed)
        ur = self.compute_unsupported_ratio(claims, retrieval_failed=retrieval_failed)
        lc, is_measured, signal_type, note = self.compute_llm_confidence(answer_text, reported_confidence)

        num_supp = sum(1 for c in claims if c.status == "SUPPORTED")
        num_weak = sum(1 for c in claims if c.status == "WEAKLY_SUPPORTED")
        num_unsupp = sum(1 for c in claims if c.status == "UNSUPPORTED")

        ret_status = "RETRIEVAL_FAILURE" if retrieval_failed else ("EMPTY_EVIDENCE" if not evidence else "SUCCESS")

        features = WebHallucinationFeatures(
            retrieval_quality=round(rq, 4),
            context_quality=round(cq, 4),
            answer_evidence_consistency=round(ac, 4),
            unsupported_claim_ratio=round(ur, 4),
            llm_confidence=round(lc, 4),
            num_claims=len(claims),
            num_supported_claims=num_supp,
            num_weak_claims=num_weak,
            num_unsupported_claims=num_unsupp,
            is_confidence_measured=is_measured,
            confidence_signal_type=signal_type,
            confidence_note=note,
            retrieval_status=ret_status,
        )

        logger.info(
            f"Extracted Web DBN Features: RQ={rq:.3f}, CQ={cq:.3f}, AC={ac:.3f}, "
            f"UR={ur:.3f}, LC={lc:.3f} (Signal: {signal_type}, Status: {ret_status})"
        )
        return features
