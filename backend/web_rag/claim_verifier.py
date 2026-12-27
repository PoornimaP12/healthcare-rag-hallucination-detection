"""Claim-level verification and evidence consistency analysis for web-retrieved medical evidence.

Decomposes candidate healthcare answers into atomic clinical claims,
and verifies each claim against retrieved web passages using semantic similarity
and clinical polarity/contradiction heuristics.

Documented Limitation:
Embedding similarity is used as a computational proxy for semantic support;
it indicates lexical-conceptual alignment with trusted web sources,
but does not constitute mathematical formal proof of clinical correctness.
"""

from __future__ import annotations

from dataclasses import dataclass, asdict
import re
from typing import Dict, List, Optional, Tuple
import numpy as np

from .passages import WebEvidencePassage
from hallucination.claim_extractor import ClaimExtractor, ClinicalClaim
from rag.embeddings import EmbeddingEngine
from utils.logging_config import get_logger

logger = get_logger(__name__)

SUPPORTED_SIMILARITY_THRESHOLD = 0.62
WEAK_SIMILARITY_THRESHOLD = 0.42

# Negation and opposition tokens for detecting conflicting claims
NEGATION_TOKENS = {
    "not", "no", "never", "cannot", "neither", "nor", "rarely", "seldom",
    "unlikely", "ineffective", "contraindicated", "harmful", "unsafe"
}


@dataclass
class VerifiedClaim(ClinicalClaim):
    """Enriched clinical claim with source URL and conflict status."""
    matched_url: Optional[str] = None
    is_contradicted: bool = False
    evidence_status: str = "SUPPORTED"  # "SUPPORTED", "WEAKLY_SUPPORTED", "UNSUPPORTED", "CONTRADICTED"
    method_note: str = "Semantic cosine proxy against retrieved web passage"


class WebClaimVerifier:
    """Verifies atomic clinical claims against web-retrieved evidence passages."""

    def __init__(self, embedding_engine: EmbeddingEngine):
        self.embedding_engine = embedding_engine
        self.extractor = ClaimExtractor()

    def extract_claims(self, answer_text: str) -> List[ClinicalClaim]:
        """Decomposes an answer string into atomic clinical claims."""
        return self.extractor.extract_claims(answer_text)

    def _check_contradiction(self, claim_text: str, passage_text: str) -> bool:
        """Heuristic check for clinical polarity conflict against specific passage sentences."""
        c_clean = claim_text.lower().strip()
        c_words = set(re.findall(r"\b[a-zA-Z]{3,}\b", c_clean))
        c_content = c_words - NEGATION_TOKENS
        if not c_content:
            return False
        c_has_neg = bool(c_words.intersection(NEGATION_TOKENS))

        # Check for direct opposition markers
        opposition_markers = [
            ("safe", "unsafe"),
            ("effective", "ineffective"),
            ("indicated", "contraindicated"),
            ("curable", "incurable"),
            ("recommended", "not recommended"),
            ("proven", "unproven"),
            ("preventable", "unpreventable"),
            ("helpful", "harmful"),
        ]

        # Split passage into individual sentences to avoid false positives across long paragraphs
        sentences = [s.strip() for s in re.split(r"(?<=[.!?])\s+", passage_text) if s.strip()]

        for sent in sentences:
            s_clean = sent.lower()
            s_words = set(re.findall(r"\b[a-zA-Z]{3,}\b", s_clean))
            s_content = s_words - NEGATION_TOKENS
            s_has_neg = bool(s_words.intersection(NEGATION_TOKENS))

            # 1. Direct opposition markers between claim and this specific sentence
            for term_a, term_b in opposition_markers:
                if (term_a in c_clean and term_b in s_clean) or (term_b in c_clean and term_a in s_clean):
                    overlap = len(c_content.intersection(s_content))
                    if overlap >= 2:
                        return True

            # 2. Polarity flip ONLY if sentence shares >= 60% of claim content words AND >= 3 words
            overlap = len(c_content.intersection(s_content))
            overlap_ratio = overlap / len(c_content)
            if overlap >= 3 and overlap_ratio >= 0.60 and (c_has_neg != s_has_neg):
                return True

        return False

    def verify_claims(
        self,
        claims: List[ClinicalClaim],
        evidence: List[WebEvidencePassage],
        retrieval_failed: bool = False
    ) -> List[ClinicalClaim]:
        """Verifies each claim against retrieved web evidence passages.
        
        Handles missing evidence and retrieval failure explicitly without silent conversion.
        """
        if not claims:
            return []

        # If retrieval completely failed or no evidence was retrieved:
        if retrieval_failed or not evidence:
            for c in claims:
                c.status = "UNSUPPORTED"
                c.support_score = 0.0
                c.matched_chunk_id = "none"
                c.matched_source = "No usable web evidence retrieved"
            logger.warning(f"All {len(claims)} claims marked UNSUPPORTED due to lack of web evidence.")
            return claims

        # Embed all claims and all evidence texts
        claim_texts = [c.text for c in claims]
        evidence_texts = [e.text for e in evidence]

        claim_embs = self.embedding_engine.embed_texts(claim_texts)
        evidence_embs = self.embedding_engine.embed_texts(evidence_texts)

        # Cosine similarity matrix: (num_claims, num_evidence)
        sim_matrix = np.dot(claim_embs, evidence_embs.T)

        for i, claim in enumerate(claims):
            best_idx = int(np.argmax(sim_matrix[i]))
            best_score = float(sim_matrix[i, best_idx])
            matched_ev = evidence[best_idx]

            claim.support_score = round(best_score, 4)
            claim.matched_chunk_id = matched_ev.chunk_id
            claim.matched_source = f"{matched_ev.title} ({matched_ev.source})"

            # Check for conflict / contradiction
            is_conflict = self._check_contradiction(claim.text, matched_ev.text)

            if is_conflict:
                claim.status = "UNSUPPORTED"
                claim.matched_source = f"Contradicted by {matched_ev.title} ({matched_ev.source})"
                logger.info(f"Claim '{claim.claim_id}' flagged as CONTRADICTED by {matched_ev.source}")
            elif best_score >= SUPPORTED_SIMILARITY_THRESHOLD:
                claim.status = "SUPPORTED"
            elif best_score >= WEAK_SIMILARITY_THRESHOLD:
                claim.status = "WEAKLY_SUPPORTED"
            else:
                claim.status = "UNSUPPORTED"

        logger.info(
            f"Verified {len(claims)} claims against web evidence: "
            f"{sum(1 for c in claims if c.status == 'SUPPORTED')} Supported, "
            f"{sum(1 for c in claims if c.status == 'WEAKLY_SUPPORTED')} Weak, "
            f"{sum(1 for c in claims if c.status == 'UNSUPPORTED')} Unsupported"
        )
        return claims
