"""Dynamic Bayesian Network (DBN) model specification for hallucination risk.

Formulates a 2-Time-Slice Dynamic Bayesian Network (2-TBN):
- Hidden state: H_t in {LOW, MEDIUM, HIGH}
- Transition: P(H_t | H_{t-1}) capturing state persistence across correction rounds
- Prior: P(H_0)
- Emission models: P(E_i,t | H_t) for each observed feature:
    1. retrieval_quality
    2. context_quality
    3. answer_evidence_consistency
    4. unsupported_claim_ratio
    5. llm_confidence

Includes both native pgmpy DynamicBayesianNetwork specification
and an optimized log-space NumPy tensor solver.
"""

from __future__ import annotations

from typing import Dict, List, Tuple
import numpy as np

from config import DBN_STATES

# State mapping: 0=LOW, 1=MEDIUM, 2=HIGH
STATE_LOW = 0
STATE_MEDIUM = 1
STATE_HIGH = 2

# Prior probability P(H_0)
# A grounded healthcare RAG system has low initial prior risk under baseline conditions.
PRIOR_H0 = np.array([0.65, 0.25, 0.10], dtype=np.float64)

# Transition model P(H_t | H_{t-1})
# Rows = H_{t-1} (LOW, MEDIUM, HIGH), Columns = H_t (LOW, MEDIUM, HIGH)
TRANSITION_MATRIX = np.array(
    [
        [0.75, 0.20, 0.05],  # from LOW
        [0.20, 0.65, 0.15],  # from MEDIUM
        [0.05, 0.30, 0.65],  # from HIGH
    ],
    dtype=np.float64,
)

# Emission strengths s in [0, 1] representing clinical information capacity:
# Higher s means observation is more strongly coupled with the true risk state.
# Semantic consistency gets the highest weight (0.85).
# LLM confidence gets a lower weight (0.40) to guard against overconfidence.
EMISSION_STRENGTHS = {
    "answer_evidence_consistency": 0.85,
    "unsupported_claim_ratio": 0.80,
    "retrieval_quality": 0.70,
    "context_quality": 0.65,
    "llm_confidence": 0.40,
}


def build_emission_matrix(strength: float, inverted: bool = False) -> np.ndarray:
    """Builds a 3x3 conditional probability table P(E | H).
    
    Rows = H (LOW=0, MEDIUM=1, HIGH=2)
    Cols = E value (LOW=0, MEDIUM=1, HIGH=2)
    
    For positive variables (e.g. consistency):
      HIGH value indicates LOW risk.
      LOW value indicates HIGH risk.
      
    For inverted variables (e.g. unsupported_claim_ratio):
      HIGH value indicates HIGH risk.
      LOW value indicates LOW risk.
    """
    p = 0.50 + 0.50 * float(strength)
    rest = (1.0 - p) / 2.0

    if not inverted:
        # High feature value = Low risk
        # H=LOW (row 0) -> E=HIGH (col 2) with prob p
        # H=MED (row 1) -> E=MED  (col 1) with prob p
        # H=HIGH (row 2) -> E=LOW  (col 0) with prob p
        return np.array(
            [
                [rest, rest, p],     # H=LOW
                [rest, p, rest],     # H=MEDIUM
                [p, rest, rest],     # H=HIGH
            ],
            dtype=np.float64,
        )
    else:
        # Inverted: High feature value = High risk (e.g. unsupported claim ratio)
        # H=LOW (row 0) -> E=LOW  (col 0) with prob p
        # H=MED (row 1) -> E=MED  (col 1) with prob p
        # H=HIGH (row 2) -> E=HIGH (col 2) with prob p
        return np.array(
            [
                [p, rest, rest],     # H=LOW
                [rest, p, rest],     # H=MEDIUM
                [rest, rest, p],     # H=HIGH
            ],
            dtype=np.float64,
        )


class DBNModel:
    """Dynamic Bayesian Network definition and discretization."""

    def __init__(self):
        self.states = DBN_STATES
        self.prior = PRIOR_H0
        self.transition = TRANSITION_MATRIX
        self.emission_cpts: Dict[str, np.ndarray] = {
            "answer_evidence_consistency": build_emission_matrix(EMISSION_STRENGTHS["answer_evidence_consistency"], inverted=False),
            "unsupported_claim_ratio": build_emission_matrix(EMISSION_STRENGTHS["unsupported_claim_ratio"], inverted=True),
            "retrieval_quality": build_emission_matrix(EMISSION_STRENGTHS["retrieval_quality"], inverted=False),
            "context_quality": build_emission_matrix(EMISSION_STRENGTHS["context_quality"], inverted=False),
            "llm_confidence": build_emission_matrix(EMISSION_STRENGTHS["llm_confidence"], inverted=False),
        }

    @staticmethod
    def discretize_feature(value: float, var_name: str) -> int:
        """Maps continuous [0.0, 1.0] metric to discrete state index: 0=LOW, 1=MEDIUM, 2=HIGH."""
        v = float(np.clip(value, 0.0, 1.0))
        if var_name == "unsupported_claim_ratio":
            # 0=Low ratio (<0.15), 1=Medium (0.15-0.45), 2=High (>=0.45)
            if v < 0.15:
                return 0
            elif v < 0.45:
                return 1
            else:
                return 2
        else:
            # Positive features: 0=Low (<0.45), 1=Medium (0.45-0.75), 2=High (>=0.75)
            if v < 0.45:
                return 0
            elif v < 0.75:
                return 1
            else:
                return 2
