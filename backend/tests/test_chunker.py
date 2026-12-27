"""Unit tests for document loading and semantic chunking."""

import pytest
from pathlib import Path
from rag.document_loader import DocumentLoader, clean_text, parse_document_header
from rag.chunker import SemanticChunker
from config import DOCUMENTS_DIR


def test_clean_text():
    raw = "Header\r\n\tSubtext   with spaces\n\n\n\nNext section"
    cleaned = clean_text(raw)
    assert "\r" not in cleaned
    assert "\t" not in cleaned
    assert "Subtext   with spaces" in cleaned


def test_parse_header():
    sample = "# Diabetes Care\nSource: American Diabetes Association\n\nBody text"
    title, source = parse_document_header(sample, "Fallback")
    assert title == "Diabetes Care"
    assert "American Diabetes Association" in source


def test_document_loader_and_chunker():
    loader = DocumentLoader(DOCUMENTS_DIR)
    docs = loader.load_documents()
    assert len(docs) >= 4, "Should load at least 4 authoritative guideline files"

    chunker = SemanticChunker(max_chunk_words=200, overlap_words=20)
    chunks = chunker.chunk_all(docs)
    assert len(chunks) > 10, "Should produce multiple semantic chunks"
    
    first = chunks[0]
    assert first.chunk_id.startswith("doc_")
    assert len(first.text) > 20
    assert first.title != ""
