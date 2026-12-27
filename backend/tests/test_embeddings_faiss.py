"""Unit tests for embeddings and FAISS vector store."""

import numpy as np
import pytest
from rag.chunker import DocumentChunk
from rag.embeddings import EmbeddingEngine
from rag.vector_store import VectorStore


def test_embedding_normalization():
    engine = EmbeddingEngine()
    texts = [
        "Diabetes causes elevated blood glucose levels.",
        "Hypertension is characterized by high systolic blood pressure."
    ]
    embs = engine.embed_texts(texts)
    assert embs.shape == (2, 384)
    # Check L2-normalization: norm must be approximately 1.0
    norms = np.linalg.norm(embs, axis=1)
    assert np.allclose(norms, 1.0, atol=1e-4)


def test_faiss_vector_store():
    engine = EmbeddingEngine()
    store = VectorStore(embedding_dim=384)

    dummy_chunks = [
        DocumentChunk(
            chunk_id="chk_1",
            document_id="doc_1",
            document_name="doc.txt",
            title="Diabetes",
            source="ADA",
            section="Symptoms",
            text="Common symptoms of diabetes include polyuria and polydipsia.",
            word_count=8
        ),
        DocumentChunk(
            chunk_id="chk_2",
            document_id="doc_2",
            document_name="doc2.txt",
            title="Asthma",
            source="GINA",
            section="Symptoms",
            text="Asthma causes recurrent wheezing, shortness of breath, and chest tightness.",
            word_count=10
        ),
    ]

    embs = engine.embed_texts([c.text for c in dummy_chunks])
    store.build_from_chunks(dummy_chunks, embs)
    assert store.index.ntotal == 2

    # Query for diabetes
    q_vec = engine.embed_query("What are symptoms of diabetes?")
    results = store.search(q_vec, top_k=2)

    assert len(results) == 2
    top_meta, top_score = results[0]
    assert top_meta["chunk_id"] == "chk_1"
    assert top_score > 0.50, "Cosine similarity for relevant chunk should be high"
