"""Targeted query reformulation for adaptive clinical correction.

Analyzes unsupported or weak claims and generates targeted, clinically
informative search queries to retrieve missing ground-truth evidence.
"""

from __future__ import annotations

import re
from typing import List

from hallucination.claim_extractor import ClinicalClaim
from utils.logging_config import get_logger

logger = get_logger(__name__)


class QueryReformulator:
    """Formulates targeted sub-queries targeting unsupported clinical claims."""

    def reformulate(
        self,
        original_query: str,
        unsupported_claims: List[ClinicalClaim]
    ) -> List[str]:
        """Synthesizes targeted search queries for missing evidence."""
        reformulations: List[str] = []

        if not unsupported_claims:
            # General fallback: expand query with clinical synonyms
            reformulations.append(f"{original_query} clinical diagnosis guidelines")
            return reformulations

        # Extract focused clinical search queries from each unsupported claim
        for claim in unsupported_claims[:2]:
            clean_text = claim.text.strip().rstrip(".")
            # Filter out non-content words
            words = re.findall(r"\b[a-zA-Z]{4,}\b", clean_text)
            keywords = [
                w for w in words
                if w.lower() not in {
                    "this", "that", "these", "those", "have", "been",
                    "could", "might", "would", "should", "includes",
                    "indicated", "clinical", "guidelines"
                }
            ]

            if keywords:
                # Combine top keywords into a targeted clinical retrieval query
                targeted_q = " ".join(keywords[:5])
                reformulations.append(f"{original_query} {targeted_q}")
            else:
                reformulations.append(f"{original_query} {clean_text[:60]}")

        # Ensure uniqueness
        unique_reformulations = list(dict.fromkeys(reformulations))
        logger.info(f"Generated {len(unique_reformulations)} reformulated queries: {unique_reformulations}")
        return unique_reformulations
