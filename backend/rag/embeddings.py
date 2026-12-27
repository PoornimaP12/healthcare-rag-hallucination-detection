"""Embedding generation engine utilizing Sentence Transformers.

Produces normalized dense vector representations for documents and search queries,
enabling exact cosine similarity computation via FAISS Inner Product (IndexFlatIP).
"""

from __future__ import annotations

from typing import List, Union
import numpy as np

from config import EMBEDDING_MODEL_NAME, EMBEDDING_DIM
from utils.logging_config import get_logger

logger = get_logger(__name__)

_MODEL_INSTANCE = None


def get_embedding_model():
    """Singleton getter for the SentenceTransformer embedding model."""
    global _MODEL_INSTANCE
    if _MODEL_INSTANCE is None:
        logger.info(f"Loading embedding model: {EMBEDDING_MODEL_NAME}")
        from sentence_transformers import SentenceTransformer
        _MODEL_INSTANCE = SentenceTransformer(EMBEDDING_MODEL_NAME)
        logger.info(f"Embedding model loaded successfully. Dim: {EMBEDDING_DIM}")
    return _MODEL_INSTANCE


class EmbeddingEngine:
    """Generates normalized vector embeddings for texts and queries."""

    def __init__(self, model_name: str = EMBEDDING_MODEL_NAME):
        self.model_name = model_name
        self.model = get_embedding_model()

    def embed_texts(self, texts: List[str], batch_size: int = 32) -> np.ndarray:
        """Computes L2-normalized dense embeddings for a list of texts.
        
        Returns:
            np.ndarray of shape (len(texts), EMBEDDING_DIM) with float32 dtype.
        """
        if not texts:
            return np.empty((0, EMBEDDING_DIM), dtype=np.float32)

        embeddings = self.model.encode(
            texts,
            batch_size=batch_size,
            show_progress_bar=False,
            normalize_embeddings=True,  # Guarantees ||v||_2 = 1.0 for cosine search
            convert_to_numpy=True
        )
        return embeddings.astype(np.float32)

    def embed_query(self, query: str) -> np.ndarray:
        """Embeds a single query string into a normalized vector of shape (1, EMBEDDING_DIM)."""
        clean_query = query.strip()
        emb = self.model.encode(
            [clean_query],
            normalize_embeddings=True,
            convert_to_numpy=True
        )
        return emb.astype(np.float32)
