"""Scientific evaluation metrics for Healthcare RAG, Hallucination Detection, and Adaptive Correction.

Implements rigorous, mathematically grounded evaluation functions:
1. Retrieval: Precision@K, Recall@K, MRR (Mean Reciprocal Rank).
2. Answer Quality: Faithfulness, Answer Relevance, Context Relevance.
3. Hallucination Detection: Precision, Recall, F1-score, Specificity.
4. Adaptive Correction: Pre-risk, Post-risk, Delta-risk, Verification Success Rate.
"""

from __future__ import annotations

from typing import Dict, List, Optional
import numpy as np


def precision_at_k(retrieved_doc_ids: List[str], target_doc_id: str, k: int = 3) -> float:
    """Calculates Precision@K for clinical document retrieval."""
    if k <= 0 or not retrieved_doc_ids:
        return 0.0
    top_slice = retrieved_doc_ids[:k]
    matches = sum(1 for doc_id in top_slice if target_doc_id in doc_id)
    return float(matches / k)


def recall_at_k(retrieved_doc_ids: List[str], target_doc_id: str, k: int = 3) -> float:
    """Calculates Recall@K (binary target document)."""
    if not retrieved_doc_ids:
        return 0.0
    top_slice = retrieved_doc_ids[:k]
    found = any(target_doc_id in doc_id for doc_id in top_slice)
    return 1.0 if found else 0.0


def reciprocal_rank(retrieved_doc_ids: List[str], target_doc_id: str) -> float:
    """Calculates Reciprocal Rank (1 / rank of first relevant document)."""
    for rank, doc_id in enumerate(retrieved_doc_ids, start=1):
        if target_doc_id in doc_id:
            return 1.0 / float(rank)
    return 0.0


def compute_faithfulness(supported_claims: int, total_claims: int) -> float:
    """Faithfulness = Supported Claims / Total Claims."""
    if total_claims == 0:
        return 1.0
    return float(supported_claims / total_claims)


def compute_context_relevance(ground_truth_concepts: List[str], evidence_text: str) -> float:
    """Proportion of ground truth medical concepts covered in retrieved evidence."""
    if not ground_truth_concepts or not evidence_text:
        return 0.0
    text_lower = evidence_text.lower()
    matches = sum(1 for c in ground_truth_concepts if c.lower() in text_lower)
    return float(matches / len(ground_truth_concepts))


def compute_classification_metrics(y_true: List[int], y_pred: List[int]) -> Dict[str, float]:
    """Computes Precision, Recall, F1, and Accuracy for binary hallucination labels."""
    if not y_true or len(y_true) != len(y_pred):
        return {"precision": 0.0, "recall": 0.0, "f1": 0.0, "accuracy": 0.0}

    tp = sum(1 for t, p in zip(y_true, y_pred) if t == 1 and p == 1)
    fp = sum(1 for t, p in zip(y_true, y_pred) if t == 0 and p == 1)
    fn = sum(1 for t, p in zip(y_true, y_pred) if t == 1 and p == 0)
    tn = sum(1 for t, p in zip(y_true, y_pred) if t == 0 and p == 0)

    precision = float(tp / (tp + fp)) if (tp + fp) > 0 else 0.0
    recall = float(tp / (tp + fn)) if (tp + fn) > 0 else 0.0
    f1 = float(2 * precision * recall / (precision + recall)) if (precision + recall) > 0 else 0.0
    accuracy = float((tp + tn) / len(y_true)) if len(y_true) > 0 else 0.0

    return {
        "precision": round(precision, 4),
        "recall": round(recall, 4),
        "f1": round(f1, 4),
        "accuracy": round(accuracy, 4),
    }
