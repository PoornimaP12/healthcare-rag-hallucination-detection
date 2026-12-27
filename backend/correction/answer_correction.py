"""Adaptive answer correction module.

Generates a revised clinical answer using expanded evidence, explicitly instructing
the generator to omit ungrounded assertions and synthesize an evidence-grounded response.
"""

from __future__ import annotations

from typing import Dict, List, Optional

from hallucination.claim_extractor import ClinicalClaim
from rag.generator import AnswerGenerator
from rag.retriever import RetrievedEvidence
from utils.logging_config import get_logger

logger = get_logger(__name__)


class AnswerCorrector:
    """Orchestrates evidence-grounded answer correction."""

    def __init__(self, generator: Optional[AnswerGenerator] = None):
        self.generator = generator or AnswerGenerator()

    def correct_answer(
        self,
        question: str,
        original_answer: str,
        unsupported_claims: List[ClinicalClaim],
        combined_evidence: List[RetrievedEvidence]
    ) -> Dict:
        """Synthesizes a corrected answer using expanded evidence and identified gaps."""
        unsupported_summary = "\n".join([f"- {c.text}" for c in unsupported_claims])
        
        correction_instruction = (
            f"The previous draft contained the following unverified/unsupported assertions:\n"
            f"{unsupported_summary}\n\n"
            f"Please revise and correct the answer. Omit any unverified claims and answer strictly "
            f"using the updated Retrieved Clinical Evidence below."
        )

        prompt_question = f"{question}\n\n[CORRECTION GUIDANCE]:\n{correction_instruction}"

        # Generate corrected answer
        gen_result = self.generator.generate(prompt_question, combined_evidence)
        logger.info("Generated corrected clinical response candidate.")
        return gen_result
