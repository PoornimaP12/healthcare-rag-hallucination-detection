"""Atomic claim extractor for clinical statements.

Decomposes generated answers into individual testable propositions
(claims) to enable granular evidence verification against retrieved guidelines.
"""

from __future__ import annotations

import re
from dataclasses import dataclass, asdict
from typing import Dict, List

from utils.logging_config import get_logger

logger = get_logger(__name__)


@dataclass
class ClinicalClaim:
    """Represents a single verifiable medical proposition."""
    claim_id: str
    text: str
    status: str = "PENDING"  # SUPPORTED | WEAKLY_SUPPORTED | UNSUPPORTED
    support_score: float = 0.0
    matched_chunk_id: str = ""
    matched_source: str = ""

    def to_dict(self) -> Dict:
        return asdict(self)


class ClaimExtractor:
    """Extracts atomic clinical propositions from text."""

    def extract_claims(self, text: str) -> List[ClinicalClaim]:
        """Splits answer text into discrete clinical propositions."""
        clean = text.strip()
        # Remove markdown bold/italics
        clean = re.sub(r"\*\*|\*", "", clean)
        # Remove citation references like [Evidence 1]
        clean = re.sub(r"\[Evidence\s+\d+\]", "", clean)
        # Remove standard disclaimer lines from claim verification
        clean = re.sub(r"(?i)this system is an academic research prototype.*", "", clean)
        clean = re.sub(r"(?i)\*?clinical note\*?:.*", "", clean)

        # Split into sentences
        raw_sentences = re.split(r"(?<=[.!?])\s+", clean)
        propositions: List[str] = []

        for s in raw_sentences:
            s_stripped = s.strip()
            # Ignore empty or very short phrases
            if len(s_stripped) < 15 or len(s_stripped.split()) < 4:
                continue

            # Check if sentence contains compound lists with commas or semicolons
            # e.g., "Symptoms include polyuria, polydipsia, and fatigue."
            colon_match = re.search(r":\s*(.+)", s_stripped)
            if colon_match and "," in colon_match.group(1):
                prefix = s_stripped[:colon_match.start()].strip()
                items = re.split(r"[,;]|\band\b", colon_match.group(1))
                for item in items:
                    item_clean = item.strip().rstrip(".")
                    if len(item_clean) >= 3:
                        propositions.append(f"{prefix} includes {item_clean}.")
            else:
                propositions.append(s_stripped)

        if not propositions and clean:
            propositions = [clean[:200]]

        claims = [
            ClinicalClaim(
                claim_id=f"claim_{idx+1:02d}",
                text=p
            )
            for idx, p in enumerate(propositions)
        ]

        logger.info(f"Extracted {len(claims)} atomic claims from answer text.")
        return claims
