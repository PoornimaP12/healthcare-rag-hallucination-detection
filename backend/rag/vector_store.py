"""FAISS vector store manager for clinical knowledge retrieval.

Maintains an IndexFlatIP (exact cosine similarity on L2-normalized vectors)
and an aligned metadata list to retrieve original chunks and clinical provenance.
"""

from __future__ import annotations

import pickle
from pathlib import Path
from typing import Dict, List, Optional, Tuple

import faiss
import numpy as np

from config import EMBEDDING_DIM, FAISS_INDEX_FILE, METADATA_FILE
from rag.chunker import DocumentChunk
from utils.logging_config import get_logger

logger = get_logger(__name__)


class VectorStore:
    """Manages FAISS vector indexing and serialization."""

    def __init__(self, embedding_dim: int = EMBEDDING_DIM):
        self.dim = embedding_dim
        # IndexFlatIP calculates inner product <u, v>.
        # Because vectors are L2-normalized, inner product strictly equals cosine similarity.
        self.index = faiss.IndexFlatIP(self.dim)
        self.metadata: List[Dict] = []

    def build_from_chunks(self, chunks: List[DocumentChunk], embeddings: np.ndarray) -> None:
        """Populates the FAISS index with chunk embeddings and stores metadata."""
        if len(chunks) != len(embeddings):
            raise ValueError(f"Mismatch: {len(chunks)} chunks vs {len(embeddings)} embeddings")

        self.index.reset()
        self.metadata = []

        if len(chunks) > 0:
            self.index.add(embeddings)
            self.metadata = [c.to_dict() for c in chunks]

        logger.info(f"FAISS index built with {self.index.ntotal} vectors of dimension {self.dim}.")

    def save(self, index_file: Optional[Path] = None, metadata_file: Optional[Path] = None) -> None:
        """Persists the FAISS binary index and metadata pickle to disk."""
        target_idx = index_file or FAISS_INDEX_FILE
        target_meta = metadata_file or METADATA_FILE

        target_idx.parent.mkdir(parents=True, exist_ok=True)
        target_meta.parent.mkdir(parents=True, exist_ok=True)

        faiss.write_index(self.index, str(target_idx))
        with open(target_meta, "wb") as f:
            pickle.dump(self.metadata, f)

        logger.info(f"FAISS index saved to {target_idx}, metadata to {target_meta}.")

    def load(self, index_file: Optional[Path] = None, metadata_file: Optional[Path] = None) -> bool:
        """Loads FAISS index and metadata from disk if available."""
        target_idx = index_file or FAISS_INDEX_FILE
        target_meta = metadata_file or METADATA_FILE

        if not target_idx.exists() or not target_meta.exists():
            logger.warning(f"Index files not found at {target_idx} / {target_meta}")
            return False

        try:
            self.index = faiss.read_index(str(target_idx))
            with open(target_meta, "rb") as f:
                self.metadata = pickle.load(f)
            logger.info(f"Loaded FAISS index with {self.index.ntotal} vectors and {len(self.metadata)} metadata records.")
            return True
        except Exception as exc:
            logger.error(f"Failed to load FAISS index: {exc}")
            return False

    def search(self, query_vector: np.ndarray, top_k: int = 5) -> List[Tuple[Dict, float]]:
        """Performs nearest neighbor search and returns list of (chunk_dict, cosine_score)."""
        if self.index.ntotal == 0:
            logger.warning("Search called on empty FAISS index.")
            return []

        k = min(top_k, self.index.ntotal)
        scores, indices = self.index.search(query_vector, k)

        results: List[Tuple[Dict, float]] = []
        for score, idx in zip(scores[0], indices[0]):
            if idx < 0 or idx >= len(self.metadata):
                continue
            meta = self.metadata[idx]
            # FAISS inner product on normalized vectors yields cosine similarity [-1.0, 1.0]
            similarity = float(score)
            results.append((meta, similarity))

        return results
