"""Exact Bayesian inference engine for the Dynamic Bayesian Network.

Implements:
1. Forward Filtering: computes real-time posterior P(H_t | e_{0:t}) for adaptive correction decisions.
2. Forward-Backward Smoothing: computes P(H_t | e_{0:T}) across all time steps for post-hoc verification.
3. Expected Posterior Risk: continuous scalar risk score in [0.0, 1.0].
4. Risk Categorization: LOW (<0.40), MEDIUM (0.40-0.69), HIGH (>=0.70).
"""

from __future__ import annotations

from dataclasses import dataclass, asdict
from typing import Dict, List, Optional, Tuple
import numpy as np

from config import DBN_STATES, HIGH_RISK_THRESHOLD, LOW_RISK_THRESHOLD
from dbn.model import DBNModel
from hallucination.features import HallucinationFeatures
from utils.logging_config import get_logger

logger = get_logger(__name__)


@dataclass
class DBNInferenceResult:
    """Output of DBN inference at a specific time step."""
    time_step: int
    posterior_distribution: Dict[str, float]  # {"LOW": p0, "MEDIUM": p1, "HIGH": p2}
    risk_probability: float                  # [0.0, 1.0]
    risk_percentage: float                   # [0.0, 100.0]
    risk_level: str                          # "LOW" | "MEDIUM" | "HIGH"
    decision: str                            # "ACCEPT" | "ACCEPT_WITH_CAUTION" | "CORRECT"
    smoothed_distribution: Optional[Dict[str, float]] = None
    evidence_states: Optional[Dict[str, str]] = None

    def to_dict(self) -> Dict:
        return asdict(self)


class DBNInferenceEngine:
    """Performs exact filtering and smoothing inference on DBN slices."""

    def __init__(self, model: Optional[DBNModel] = None):
        self.model = model or DBNModel()
        self.num_states = len(self.model.states)
        self._log_transition = np.log(self.model.transition + 1e-12)
        self._log_prior = np.log(self.model.prior + 1e-12)
        self._log_emissions = {
            k: np.log(v + 1e-12) for k, v in self.model.emission_cpts.items()
        }

    def _compute_slice_log_likelihood(self, discrete_evidence: Dict[str, int]) -> np.ndarray:
        """Computes log P(e_t | H_t) summed across all observed features."""
        total_log_lik = np.zeros(self.num_states, dtype=np.float64)
        for var_name, state_idx in discrete_evidence.items():
            cpt = self._log_emissions.get(var_name)
            if cpt is not None and 0 <= state_idx < self.num_states:
                total_log_lik += cpt[:, state_idx]
        return total_log_lik

    def _logsumexp(self, arr: np.ndarray) -> float:
        m = float(np.max(arr))
        return m + float(np.log(np.sum(np.exp(arr - m))))

    def _normalize_log_dist(self, log_dist: np.ndarray) -> np.ndarray:
        log_norm = self._logsumexp(log_dist)
        return np.exp(log_dist - log_norm)

    def discretize_features(self, features: HallucinationFeatures) -> Dict[str, int]:
        """Discretizes continuous hallucination features into {0, 1, 2} state indices."""
        return {
            "retrieval_quality": self.model.discretize_feature(features.retrieval_quality, "retrieval_quality"),
            "context_quality": self.model.discretize_feature(features.context_quality, "context_quality"),
            "answer_evidence_consistency": self.model.discretize_feature(features.answer_evidence_consistency, "answer_evidence_consistency"),
            "unsupported_claim_ratio": self.model.discretize_feature(features.unsupported_claim_ratio, "unsupported_claim_ratio"),
            "llm_confidence": self.model.discretize_feature(features.llm_confidence or 0.70, "llm_confidence"),
        }

    def compute_expected_risk(self, posterior: np.ndarray) -> float:
        """Computes scalar expected hallucination risk: 0.0*P(LOW) + 0.5*P(MEDIUM) + 1.0*P(HIGH)."""
        weights = np.array([0.0, 0.5, 1.0], dtype=np.float64)
        expected = float(np.dot(posterior, weights))
        return float(np.clip(expected, 0.0, 1.0))

    def classify_risk(self, risk_prob: float) -> Tuple[str, str]:
        """Maps risk probability to categorical risk level and clinical decision."""
        if risk_prob < LOW_RISK_THRESHOLD:
            return "LOW", "ACCEPT"
        elif risk_prob < HIGH_RISK_THRESHOLD:
            return "MEDIUM", "ACCEPT_WITH_CAUTION"
        else:
            return "HIGH", "CORRECT"

    def filter_step(
        self,
        features: HallucinationFeatures,
        prev_posterior: Optional[np.ndarray] = None,
        time_step: int = 0
    ) -> Tuple[np.ndarray, DBNInferenceResult]:
        """Executes a single forward filtering step at time slice t."""
        discrete_ev = self.discretize_features(features)
        log_lik = self._compute_slice_log_likelihood(discrete_ev)

        if time_step == 0 or prev_posterior is None:
            # t = 0: Posterior ~ Prior * Likelihood
            log_posterior = self._log_prior + log_lik
        else:
            # t > 0: Predict step: P(H_t | e_{0:t-1}) = sum_{H_{t-1}} P(H_{t-1} | e_{0:t-1}) P(H_t | H_{t-1})
            predicted = np.dot(prev_posterior, self.model.transition)
            log_predicted = np.log(predicted + 1e-12)
            log_posterior = log_predicted + log_lik

        posterior = self._normalize_log_dist(log_posterior)
        risk_prob = round(self.compute_expected_risk(posterior), 4)
        risk_level, decision = self.classify_risk(risk_prob)

        dist_dict = {
            self.model.states[i]: round(float(posterior[i]), 4)
            for i in range(self.num_states)
        }
        
        state_labels = ["LOW", "MEDIUM", "HIGH"]
        ev_readable = {k: state_labels[v] for k, v in discrete_ev.items()}

        result = DBNInferenceResult(
            time_step=time_step,
            posterior_distribution=dist_dict,
            risk_probability=risk_prob,
            risk_percentage=round(risk_prob * 100.0, 1),
            risk_level=risk_level,
            decision=decision,
            evidence_states=ev_readable
        )

        logger.info(
            f"DBN Step t={time_step}: Risk={risk_prob} ({risk_level}) -> Decision={decision} | "
            f"P(LOW)={dist_dict['LOW']}, P(MED)={dist_dict['MEDIUM']}, P(HIGH)={dist_dict['HIGH']}"
        )
        return posterior, result

    def smooth_trajectory(
        self,
        evidence_sequence: List[HallucinationFeatures]
    ) -> List[DBNInferenceResult]:
        """Runs full forward-backward smoothing over a sequence of correction rounds."""
        T = len(evidence_sequence)
        if T == 0:
            return []

        # 1. Forward pass (filtering)
        forward_posteriors: List[np.ndarray] = []
        forward_results: List[DBNInferenceResult] = []
        prev_p = None

        for t, feat in enumerate(evidence_sequence):
            p, res = self.filter_step(feat, prev_posterior=prev_p, time_step=t)
            forward_posteriors.append(p)
            forward_results.append(res)
            prev_p = p

        if T == 1:
            return forward_results

        # 2. Backward smoothing pass (Rauch-Tung-Striebel style)
        smoothed = [forward_posteriors[-1].copy()]
        for t in range(T - 2, -1, -1):
            curr_filt = forward_posteriors[t]
            # Predicted next: P(H_{t+1} | e_{0:t})
            pred_next = np.dot(curr_filt, self.model.transition)
            # Backward operator
            ratio = smoothed[0] / (pred_next + 1e-12)
            smooth_t = curr_filt * np.dot(self.model.transition, ratio)
            smooth_t = smooth_t / np.sum(smooth_t)
            smoothed.insert(0, smooth_t)

        # Attach smoothed distributions to results
        for t in range(T):
            smooth_dist = {
                self.model.states[i]: round(float(smoothed[t][i]), 4)
                for i in range(self.num_states)
            }
            forward_results[t].smoothed_distribution = smooth_dist

        return forward_results
