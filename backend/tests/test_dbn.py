"""Unit tests for Dynamic Bayesian Network inference."""

import numpy as np
import pytest
from dbn.model import DBNModel
from dbn.inference import DBNInferenceEngine
from hallucination.features import HallucinationFeatures


def test_dbn_filtering_low_risk():
    engine = DBNInferenceEngine()

    # Create high-grounding feature set
    good_features = HallucinationFeatures(
        retrieval_quality=0.85,
        context_quality=0.80,
        answer_evidence_consistency=0.88,
        unsupported_claim_ratio=0.0,
        llm_confidence=0.90,
        num_claims=3,
        num_supported_claims=3,
        num_weak_claims=0,
        num_unsupported_claims=0
    )

    _, res = engine.filter_step(good_features, time_step=0)
    assert res.risk_level == "LOW"
    assert res.risk_probability < 0.40
    assert res.decision == "ACCEPT"


def test_dbn_filtering_high_risk():
    engine = DBNInferenceEngine()

    # Create poor-grounding feature set
    poor_features = HallucinationFeatures(
        retrieval_quality=0.15,
        context_quality=0.20,
        answer_evidence_consistency=0.25,
        unsupported_claim_ratio=0.80,
        llm_confidence=0.40,
        num_claims=4,
        num_supported_claims=0,
        num_weak_claims=1,
        num_unsupported_claims=3
    )

    _, res = engine.filter_step(poor_features, time_step=0)
    assert res.risk_level == "HIGH"
    assert res.risk_probability >= 0.70
    assert res.decision == "CORRECT"


def test_dbn_smoothing_trajectory():
    engine = DBNInferenceEngine()

    poor_features = HallucinationFeatures(
        retrieval_quality=0.20,
        context_quality=0.20,
        answer_evidence_consistency=0.25,
        unsupported_claim_ratio=0.75,
        llm_confidence=0.50,
        num_claims=3,
        num_supported_claims=0,
        num_weak_claims=1,
        num_unsupported_claims=2
    )
    good_features = HallucinationFeatures(
        retrieval_quality=0.85,
        context_quality=0.85,
        answer_evidence_consistency=0.90,
        unsupported_claim_ratio=0.0,
        llm_confidence=0.92,
        num_claims=3,
        num_supported_claims=3,
        num_weak_claims=0,
        num_unsupported_claims=0
    )

    trajectory = engine.smooth_trajectory([poor_features, good_features])
    assert len(trajectory) == 2
    assert trajectory[0].risk_probability > trajectory[1].risk_probability
    assert trajectory[0].smoothed_distribution is not None
