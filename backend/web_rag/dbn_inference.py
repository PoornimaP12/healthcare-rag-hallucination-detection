"""Exact Bayesian inference engine for the web-grounded Dynamic Bayesian Network.

Implements:
1. Log-space exact forward filtering for real-time risk estimation and correction triggering.
2. Forward-backward smoothing across correction rounds.
3. Continuous expected risk score in [0.0, 1.0].
4. Documented provisional decision thresholds and safe medical escalation policies.
"""

from __future__ import annotations

from dataclasses import dataclass, asdict
from typing import Dict, List, Optional, Tuple
import numpy as np

from .dbn_model import WebDBNModel
from .features import WebHallucinationFeatures
from utils.logging_config import get_logger

logger = get_logger(__name__)

# Documented provisional thresholds for web-grounded pipeline
LOW_RISK_THRESHOLD = 0.35
HIGH_RISK_THRESHOLD = 0.65


@dataclass
class WebDBNInferenceResult:
    """Structured output of DBN inference at a specific time step."""
    time_step: int
    posterior_distribution: Dict[str, float]  # {"LOW": p0, "MEDIUM": p1, "HIGH": p2}
    risk_probability: float                  # [0.0, 1.0]
    risk_percentage: float                   # [0.0, 100.0]
    risk_level: str                          # "LOW" | "MEDIUM" | "HIGH"
    decision: str                            # "ACCEPT" | "ACCEPT_WITH_CAUTION" | "CORRECT" | "EVIDENCE_INSUFFICIENT"
    smoothed_distribution: Optional[Dict[str, float]] = None
    evidence_states: Optional[Dict[str, str]] = None
    calibration_status: str = "PROVISIONAL_UNVALIDATED_PROTOTYPE"

    def to_dict(self) -> Dict:
        return asdict(self)


class WebDBNInferenceEngine:
    """Exact log-space Bayesian inference engine for website-retrieved evidence."""

    def __init__(self, model: Optional[WebDBNModel] = None):
        self.model = model or WebDBNModel()
        self.num_states = len(self.model.states)
        self._log_transition = np.log(self.model.transition + 1e-15)
        self._log_prior = np.log(self.model.prior + 1e-15)
        self._log_emissions = {
            k: np.log(v + 1e-15) for k, v in self.model.emission_cpts.items()
        }

    def _logsumexp(self, arr: np.ndarray) -> float:
        """Numerically stable log-sum-exp."""
        m = float(np.max(arr))
        return m + float(np.log(np.sum(np.exp(arr - m))))

    def _normalize_log_dist(self, log_dist: np.ndarray) -> np.ndarray:
        """Converts unnormalized log probabilities to a valid normalized distribution."""
        log_norm = self._logsumexp(log_dist)
        return np.exp(log_dist - log_norm)

    def discretize_features(self, features: WebHallucinationFeatures) -> Dict[str, int]:
        """Maps continuous feature values to discrete state indices {0=LOW, 1=MEDIUM, 2=HIGH}."""
        return {
            "retrieval_quality": self.model.discretize_feature(features.retrieval_quality, "retrieval_quality"),
            "context_quality": self.model.discretize_feature(features.context_quality, "context_quality"),
            "answer_evidence_consistency": self.model.discretize_feature(features.answer_evidence_consistency, "answer_evidence_consistency"),
            "unsupported_claim_ratio": self.model.discretize_feature(features.unsupported_claim_ratio, "unsupported_claim_ratio"),
            "llm_confidence": self.model.discretize_feature(features.llm_confidence, "llm_confidence"),
        }

    def _compute_slice_log_likelihood(self, discrete_evidence: Dict[str, int]) -> np.ndarray:
        """Computes log P(e_t | H_t) summed across all observed features."""
        total_log_lik = np.zeros(self.num_states, dtype=np.float64)
        for var_name, state_idx in discrete_evidence.items():
            cpt = self._log_emissions.get(var_name)
            if cpt is not None and 0 <= state_idx < self.num_states:
                total_log_lik += cpt[:, state_idx]
        return total_log_lik

    def compute_expected_risk(self, posterior: np.ndarray) -> float:
        """Computes continuous scalar expected risk: 0.0*P(LOW) + 0.5*P(MED) + 1.0*P(HIGH)."""
        weights = np.array([0.0, 0.5, 1.0], dtype=np.float64)
        expected = float(np.dot(posterior, weights))
        return float(np.clip(expected, 0.0, 1.0))

    def classify_risk(
        self,
        risk_prob: float,
        retrieval_status: str = "SUCCESS"
    ) -> Tuple[str, str]:
        """Maps risk probability to categorical risk level and clinical decision.
        
        Handles failure / insufficient evidence modes safely without misleading claims.
        """
        if retrieval_status == "RETRIEVAL_FAILURE":
            return "HIGH", "RETRIEVAL_FAILURE_ESCALATE"
        elif retrieval_status == "EMPTY_EVIDENCE":
            return "HIGH", "EVIDENCE_INSUFFICIENT"

        if risk_prob < LOW_RISK_THRESHOLD:
            return "LOW", "ACCEPT"
        elif risk_prob < HIGH_RISK_THRESHOLD:
            return "MEDIUM", "ACCEPT_WITH_CAUTION"
        else:
            return "HIGH", "CORRECT"

    def filter_step(
        self,
        features: WebHallucinationFeatures,
        prev_posterior: Optional[np.ndarray] = None,
        time_step: int = 0
    ) -> Tuple[np.ndarray, WebDBNInferenceResult]:
        """Executes a single forward filtering step at time slice t."""
        discrete_ev = self.discretize_features(features)
        log_lik = self._compute_slice_log_likelihood(discrete_ev)

        if time_step == 0 or prev_posterior is None:
            # t = 0: Posterior ~ Prior * Likelihood
            log_posterior = self._log_prior + log_lik
        else:
            # t > 0: Predict step: P(H_t | e_{0:t-1}) = sum_{H_{t-1}} P(H_{t-1} | e_{0:t-1}) P(H_t | H_{t-1})
            predicted = np.dot(prev_posterior, self.model.transition)
            log_predicted = np.log(predicted + 1e-15)
            log_posterior = log_predicted + log_lik

        posterior = self._normalize_log_dist(log_posterior)
        risk_prob = round(self.compute_expected_risk(posterior), 4)
        risk_level, decision = self.classify_risk(risk_prob, features.retrieval_status)

        dist_dict = {
            self.model.states[i]: round(float(posterior[i]), 4)
            for i in range(self.num_states)
        }

        state_labels = ["LOW", "MEDIUM", "HIGH"]
        ev_readable = {k: state_labels[v] for k, v in discrete_ev.items()}

        result = WebDBNInferenceResult(
            time_step=time_step,
            posterior_distribution=dist_dict,
            risk_probability=risk_prob,
            risk_percentage=round(risk_prob * 100.0, 1),
            risk_level=risk_level,
            decision=decision,
            evidence_states=ev_readable,
            calibration_status="PROVISIONAL_UNVALIDATED_PROTOTYPE"
        )

        logger.info(
            f"Web DBN Step t={time_step}: Risk={risk_prob:.3f} ({risk_level}) -> Decision={decision} | "
            f"P(LOW)={dist_dict['LOW']:.3f}, P(MED)={dist_dict['MEDIUM']:.3f}, P(HIGH)={dist_dict['HIGH']:.3f}"
        )
        return posterior, result

    def smooth_trajectory(
        self,
        evidence_sequence: List[WebHallucinationFeatures]
    ) -> List[WebDBNInferenceResult]:
        """Runs forward-backward smoothing over a sequence of correction rounds."""
        T = len(evidence_sequence)
        if T == 0:
            return []

        # 1. Forward filtering pass
        filtered_posteriors: List[np.ndarray] = []
        filtered_results: List[WebDBNInferenceResult] = []

        prev_post: Optional[np.ndarray] = None
        for t, feat in enumerate(evidence_sequence):
            post, res = self.filter_step(feat, prev_posterior=prev_post, time_step=t)
            filtered_posteriors.append(post)
            filtered_results.append(res)
            prev_post = post

        if T == 1:
            filtered_results[0].smoothed_distribution = filtered_results[0].posterior_distribution
            return filtered_results

        # 2. Backward smoothing pass (Rauch-Tung-Striebel style on discrete HMM/DBN)
        smoothed_posteriors = [np.copy(filtered_posteriors[-1])]

        for t in range(T - 2, -1, -1):
            # Prediction: P(H_{t+1} | e_{0:t}) = sum_{H_t} P(H_t | e_{0:t}) P(H_{t+1} | H_t)
            pred_next = np.dot(filtered_posteriors[t], self.model.transition) + 1e-15
            # Smoothed: P(H_t | e_{0:T}) = P(H_t | e_{0:t}) * sum_{H_{t+1}} P(H_{t+1} | H_t) * (P(H_{t+1} | e_{0:T}) / P(H_{t+1} | e_{0:t}))
            ratio = smoothed_posteriors[0] / pred_next
            backward_factor = np.dot(self.model.transition, ratio)
            smoothed = filtered_posteriors[t] * backward_factor
            smoothed /= np.sum(smoothed)
            smoothed_posteriors.insert(0, smoothed)

        # Update results with smoothed distributions
        for t in range(T):
            dist_dict = {
                self.model.states[i]: round(float(smoothed_posteriors[t][i]), 4)
                for i in range(self.num_states)
            }
            filtered_results[t].smoothed_distribution = dist_dict

        return filtered_results
