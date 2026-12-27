"""Dynamic Bayesian Network (DBN) specification for web-grounded medical evidence.

Formulates a 2-Time-Slice Dynamic Bayesian Network (2-TBN):
- Hidden Risk State H_t in {LOW: 0, MEDIUM: 1, HIGH: 2}
- Prior P(H_0) adapted for open-web healthcare retrieval
- Transition Model P(H_t | H_{t-1}) representing state persistence across web re-retrieval
- Emission Models P(E_i,t | H_t) for the 5 redesigned web features:
    1. retrieval_quality (RQ)
    2. context_quality (CQ)
    3. answer_evidence_consistency (AC)
    4. unsupported_claim_ratio (UR)
    5. llm_confidence (LC)

PROVISIONAL STATUS NOTICE:
All prior, transition, and conditional probability tables (CPTs) in this module
are explicitly labeled as PROVISIONAL EXPERT-DESIGNED PROTOTYPE PARAMETERS.
They are not claimed to be empirically calibrated on patient clinical trial outcomes.
"""

from __future__ import annotations

from typing import Dict, List, Tuple
import numpy as np

# State mapping
STATE_LOW = 0
STATE_MEDIUM = 1
STATE_HIGH = 2
DBN_STATES = ["LOW", "MEDIUM", "HIGH"]

# ---------------------------------------------------------------------------
# 1. Prior Distribution P(H_0) - PROVISIONAL EXPERT PARAMETER
# ---------------------------------------------------------------------------
# Rationale: Open-web healthcare retrieval introduces more document heterogeneity
# than a curated local store. The baseline prior is balanced to avoid overconfidence
# before evidence is retrieved and verified.
PRIOR_H0 = np.array([0.50, 0.35, 0.15], dtype=np.float64)

# ---------------------------------------------------------------------------
# 2. Transition Matrix P(H_t | H_{t-1}) - PROVISIONAL STAGE TRANSITION
# ---------------------------------------------------------------------------
# Rows = H_{t-1} (LOW, MEDIUM, HIGH), Columns = H_t (LOW, MEDIUM, HIGH)
# Captures probability of risk evolution during adaptive web re-retrieval rounds.
TRANSITION_MATRIX = np.array(
    [
        [0.80, 0.15, 0.05],  # from LOW: persists low, rarely degrades
        [0.30, 0.55, 0.15],  # from MEDIUM: follow-up search can resolve to low
        [0.15, 0.40, 0.45],  # from HIGH: targeted search can resolve gaps, but persists if absent
    ],
    dtype=np.float64,
)

# ---------------------------------------------------------------------------
# 3. Observation Coupling / Emission Strengths
# ---------------------------------------------------------------------------
# Information capacity s in [0, 1] for each observation:
# - AC: highest weight (0.85) - direct semantic alignment with web passages
# - UR: high weight (0.80) - proportion of ungrounded propositions
# - RQ: substantial weight (0.70) - cosine strength of retrieved web passages
# - CQ: moderate weight (0.65) - keyword concept coverage across trusted domains
# - LC: lowest weight (0.35) - guards against uncalibrated model overconfidence
EMISSION_STRENGTHS: Dict[str, float] = {
    "answer_evidence_consistency": 0.85,
    "unsupported_claim_ratio": 0.80,
    "retrieval_quality": 0.70,
    "context_quality": 0.65,
    "llm_confidence": 0.35,
}


def build_validated_cpt(strength: float, inverted: bool = False) -> np.ndarray:
    """Builds a mathematically validated 3x3 conditional probability table P(E | H).
    
    Guarantees every row sums strictly to 1.0 within floating-point tolerance.
    """
    p = 0.50 + 0.50 * float(np.clip(strength, 0.10, 0.95))
    rest = (1.0 - p) / 2.0

    if not inverted:
        # Standard positive features (higher feature = lower risk)
        # H=LOW (row 0)  -> E=HIGH (col 2) with prob p
        # H=MED (row 1)  -> E=MED  (col 1) with prob p
        # H=HIGH (row 2) -> E=LOW  (col 0) with prob p
        cpt = np.array(
            [
                [rest, rest, p],     # H=LOW
                [rest, p, rest],     # H=MEDIUM
                [p, rest, rest],     # H=HIGH
            ],
            dtype=np.float64,
        )
    else:
        # Inverted features (higher feature = higher risk, e.g. unsupported ratio)
        # H=LOW (row 0)  -> E=LOW  (col 0) with prob p
        # H=MED (row 1)  -> E=MED  (col 1) with prob p
        # H=HIGH (row 2) -> E=HIGH (col 2) with prob p
        cpt = np.array(
            [
                [p, rest, rest],     # H=LOW
                [rest, p, rest],     # H=MEDIUM
                [rest, rest, p],     # H=HIGH
            ],
            dtype=np.float64,
        )

    # Validate row normalization
    row_sums = cpt.sum(axis=1)
    if not np.allclose(row_sums, 1.0, atol=1e-7):
        raise ValueError(f"CPT row normalization failed: sums={row_sums}")

    return cpt


class WebDBNModel:
    """Dynamic Bayesian Network model for website evidence risk estimation."""

    def __init__(self):
        self.states = DBN_STATES
        self.prior = PRIOR_H0
        self.transition = TRANSITION_MATRIX
        self.emission_cpts: Dict[str, np.ndarray] = {
            "answer_evidence_consistency": build_validated_cpt(EMISSION_STRENGTHS["answer_evidence_consistency"], inverted=False),
            "unsupported_claim_ratio": build_validated_cpt(EMISSION_STRENGTHS["unsupported_claim_ratio"], inverted=True),
            "retrieval_quality": build_validated_cpt(EMISSION_STRENGTHS["retrieval_quality"], inverted=False),
            "context_quality": build_validated_cpt(EMISSION_STRENGTHS["context_quality"], inverted=False),
            "llm_confidence": build_validated_cpt(EMISSION_STRENGTHS["llm_confidence"], inverted=False),
        }
        self.validate_model()

    def validate_model(self) -> None:
        """Validates all probability tables for normalization and shape."""
        assert np.isclose(self.prior.sum(), 1.0), "Prior must sum to 1.0"
        assert np.allclose(self.transition.sum(axis=1), 1.0), "Transition rows must sum to 1.0"
        for name, cpt in self.emission_cpts.items():
            assert cpt.shape == (3, 3), f"CPT '{name}' must be shape (3, 3)"
            assert np.allclose(cpt.sum(axis=1), 1.0), f"CPT '{name}' rows must sum to 1.0"

    @staticmethod
    def discretize_feature(value: float, var_name: str) -> int:
        """Discretizes continuous metric [0.0, 1.0] to state index {0=LOW, 1=MEDIUM, 2=HIGH}."""
        v = float(np.clip(value, 0.0, 1.0))
        if var_name == "unsupported_claim_ratio":
            # Inverted: 0=Low ratio (<0.15), 1=Medium (0.15-0.45), 2=High (>=0.45)
            if v < 0.15:
                return 0
            elif v < 0.45:
                return 1
            else:
                return 2
        else:
            # Positive features: 0=Low (<0.40), 1=Medium (0.40-0.70), 2=High (>=0.70)
            if v < 0.40:
                return 0
            elif v < 0.70:
                return 1
            else:
                return 2
