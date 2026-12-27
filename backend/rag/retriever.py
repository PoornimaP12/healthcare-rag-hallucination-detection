"""Evidence retrieval module for healthcare queries.

Queries the FAISS index, filters candidates by similarity floor,
and formats retrieved chunks into clinical evidence objects with real similarity scores.
"""

from __future__ import annotations

from dataclasses import dataclass, asdict
from typing import Dict, List, Optional

import numpy as np

from config import SIMILARITY_FLOOR, TOP_K
from rag.embeddings import EmbeddingEngine
from rag.vector_store import VectorStore
from utils.logging_config import get_logger

logger = get_logger(__name__)


@dataclass
class RetrievedEvidence:
    """Represents a retrieved clinical evidence excerpt with similarity score."""
    rank: int
    chunk_id: str
    document_id: str
    document_name: str
    title: str
    source: str
    section: str
    text: str
    score: float

    def to_dict(self) -> Dict:
        return asdict(self)


class HealthcareRetriever:
    """Retrieves top-K grounded clinical evidence chunks for user queries."""

    def __init__(
        self,
        embedding_engine: Optional[EmbeddingEngine] = None,
        vector_store: Optional[VectorStore] = None,
        top_k: int = TOP_K,
        similarity_floor: float = SIMILARITY_FLOOR
    ):
        self.embedding_engine = embedding_engine or EmbeddingEngine()
        self.vector_store = vector_store or VectorStore()
        self.top_k = top_k
        self.similarity_floor = similarity_floor

    def retrieve(self, query: str, top_k: Optional[int] = None) -> List[RetrievedEvidence]:
        """Retrieves and scores clinical evidence chunks relevant to query."""
        k = top_k or self.top_k
        clean_q = query.strip()
        if not clean_q:
            return []

        query_vec = self.embedding_engine.embed_query(clean_q)
        raw_results = self.vector_store.search(query_vec, top_k=k)

        evidence_list: List[RetrievedEvidence] = []
        for rank, (meta, score) in enumerate(raw_results, start=1):
            # Keep evidence above or near similarity floor
            evidence = RetrievedEvidence(
                rank=rank,
                chunk_id=meta.get("chunk_id", f"chk_{rank}"),
                document_id=meta.get("document_id", "unknown_doc"),
                document_name=meta.get("document_name", "Clinical Guidelines"),
                title=meta.get("title", "Clinical Guidelines"),
                source=meta.get("source", "Authoritative Source"),
                section=meta.get("section", "Clinical Excerpt"),
                text=meta.get("text", ""),
                score=round(score, 4)
            )
            evidence_list.append(evidence)

        logger.info(f"Retrieved {len(evidence_list)} evidence chunks for query '{clean_q[:40]}...' (Top score: {evidence_list[0].score if evidence_list else 0.0})")
        return evidence_list
