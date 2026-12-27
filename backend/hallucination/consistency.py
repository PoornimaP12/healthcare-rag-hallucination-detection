"""Claim-to-evidence consistency and semantic verification.

Quantifies semantic alignment between individual clinical claims and retrieved
guideline excerpts using normalized cosine similarity from Sentence-Transformers.
"""

from __future__ import annotations

from typing import Dict, List, Tuple
import numpy as np

from hallucination.claim_extractor import ClinicalClaim
from rag.embeddings import EmbeddingEngine
from rag.retriever import RetrievedEvidence
from utils.logging_config import get_logger

logger = get_logger(__name__)

SUPPORTED_THRESHOLD = 0.65
WEAKLY_SUPPORTED_THRESHOLD = 0.45


class ConsistencyAnalyzer:
    """Verifies clinical claims against retrieved evidence chunks."""

    def __init__(self, embedding_engine: EmbeddingEngine):
        self.embedding_engine = embedding_engine

    def verify_claims(
        self,
        claims: List[ClinicalClaim],
        evidence: List[RetrievedEvidence]
    ) -> List[ClinicalClaim]:
        """Calculates exact cosine similarity between each claim and evidence excerpts."""
        if not claims or not evidence:
            for c in claims:
                c.status = "UNSUPPORTED"
                c.support_score = 0.0
            return claims

        # Embed all claims and all evidence texts
        claim_texts = [c.text for c in claims]
        evidence_texts = [e.text for e in evidence]

        claim_embs = self.embedding_engine.embed_texts(claim_texts)      # (num_claims, dim)
        evidence_embs = self.embedding_engine.embed_texts(evidence_texts) # (num_evidence, dim)

        # Compute cosine similarity matrix: (num_claims, num_evidence)
        sim_matrix = np.dot(claim_embs, evidence_embs.T)

        for i, claim in enumerate(claims):
            best_idx = int(np.argmax(sim_matrix[i]))
            best_score = float(sim_matrix[i, best_idx])
            matched_ev = evidence[best_idx]

            claim.support_score = round(best_score, 4)
            claim.matched_chunk_id = matched_ev.chunk_id
            claim.matched_source = f"{matched_ev.title} ({matched_ev.section})"

            if best_score >= SUPPORTED_THRESHOLD:
                claim.status = "SUPPORTED"
            elif best_score >= WEAKLY_SUPPORTED_THRESHOLD:
                claim.status = "WEAKLY_SUPPORTED"
            else:
                claim.status = "UNSUPPORTED"

        logger.info(
            f"Verified {len(claims)} claims: "
            f"{sum(1 for c in claims if c.status == 'SUPPORTED')} Supported, "
            f"{sum(1 for c in claims if c.status == 'WEAKLY_SUPPORTED')} Weak, "
            f"{sum(1 for c in claims if c.status == 'UNSUPPORTED')} Unsupported"
        )
        return claims
