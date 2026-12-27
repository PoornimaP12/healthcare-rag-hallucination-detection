"""Evaluation framework package."""
from .metrics import (
    precision_at_k,
    recall_at_k,
    reciprocal_rank,
    compute_faithfulness,
    compute_context_relevance,
    compute_classification_metrics,
)
from .evaluator import PipelineEvaluator

__all__ = [
    "precision_at_k",
    "recall_at_k",
    "reciprocal_rank",
    "compute_faithfulness",
    "compute_context_relevance",
    "compute_classification_metrics",
    "PipelineEvaluator",
]
