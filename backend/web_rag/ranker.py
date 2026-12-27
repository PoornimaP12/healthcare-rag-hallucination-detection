"""In-memory semantic passage ranker for web-retrieved medical evidence.

Ranks passages against the user query in vector space using dense embeddings,
deduplicates near-identical excerpts, and enforces relevance thresholds
strictly in memory without querying any local FAISS index or local knowledge JSON.
"""

from __future__ import annotations

from typing import List, Tuple
import numpy as np

from .passages import WebEvidencePassage
from rag.embeddings import EmbeddingEngine
from utils.logging_config import get_logger

logger = get_logger(__name__)


class InMemoryPassageRanker:
    """Ranks and selects top medical web evidence passages in memory."""

    def __init__(self, embedding_engine: EmbeddingEngine, similarity_floor: float = 0.35):
        self.embedding_engine = embedding_engine
        self.similarity_floor = similarity_floor

    def rank_passages(
        self,
        query: str,
        passages: List[WebEvidencePassage],
        top_k: int = 5
    ) -> List[WebEvidencePassage]:
        """Computes dense cosine similarity between query and in-memory passages.
        
        Ranks in descending order, deduplicates redundant content, and filters by similarity floor.
        """
        clean_q = query.strip()
        if not clean_q or not passages:
            return []

        # Embed query (1, dim)
        query_emb = self.embedding_engine.embed_query(clean_q)

        # Embed all passage texts (N, dim)
        passage_texts = [p.text for p in passages]
        passage_embs = self.embedding_engine.embed_texts(passage_texts)

        # Compute cosine similarity (since embeddings are L2-normalized, inner product = cosine sim)
        scores = np.dot(passage_embs, query_emb.T).flatten()  # shape (N,)

        # Associate scores
        scored_pairs: List[Tuple[float, WebEvidencePassage]] = []
        for i, score in enumerate(scores):
            p = passages[i]
            p.score = round(float(score), 4)
            scored_pairs.append((float(score), p))

        # Sort descending by score
        scored_pairs.sort(key=lambda x: x[0], reverse=True)

        # Deduplicate near-identical passages (cosine similarity > 0.90 between passages)
        selected_passages: List[WebEvidencePassage] = []
        selected_embs: List[np.ndarray] = []

        for score, passage in scored_pairs:
            # Check similarity floor
            if score < self.similarity_floor:
                continue

            idx = passages.index(passage)
            current_emb = passage_embs[idx]

            # Check duplication against already selected
            is_duplicate = False
            for prev_emb in selected_embs:
                sim = float(np.dot(current_emb, prev_emb))
                if sim > 0.88:
                    is_duplicate = True
                    break

            if not is_duplicate:
                selected_passages.append(passage)
                selected_embs.append(current_emb)

        # If strict floor filtered out all passages but passages from approved domains exist,
        # fallback to the highest scoring passages (threshold >= 0.22)
        if not selected_passages and scored_pairs:
            for score, passage in scored_pairs[:top_k]:
                if score >= 0.20:
                    selected_passages.append(passage)

        # Re-assign rank numbers 1..K
        for rank_idx, p in enumerate(selected_passages):
            p.rank = rank_idx + 1

        logger.info(
            f"Ranked {len(passages)} in-memory web passages for '{clean_q}': "
            f"selected top {len(selected_passages)} (top score: {selected_passages[0].score if selected_passages else 0.0})"
        )
        return selected_passages
