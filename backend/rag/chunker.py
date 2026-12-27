"""Semantic document chunker for clinical guidelines.

Segments documents into bounded, context-preserving chunks with paragraph
and section boundary awareness, generating metadata-rich chunks for vector search.
"""

from __future__ import annotations

import json
import re
from dataclasses import dataclass, asdict
from pathlib import Path
from typing import Dict, List, Optional

from rag.document_loader import HealthcareDocument
from config import CHUNKS_FILE
from utils.logging_config import get_logger

logger = get_logger(__name__)


@dataclass
class DocumentChunk:
    """Represents a single indexed chunk of healthcare knowledge."""
    chunk_id: str
    document_id: str
    document_name: str
    title: str
    source: str
    section: str
    text: str
    word_count: int

    def to_dict(self) -> Dict:
        return asdict(self)


class SemanticChunker:
    """Splits documents into coherent chunks respecting markdown headings and paragraphs."""

    def __init__(self, target_chunk_words: int = 150, max_chunk_words: int = 250, overlap_words: int = 30):
        self.target_chunk_words = target_chunk_words
        self.max_chunk_words = max_chunk_words
        self.overlap_words = overlap_words

    def chunk_document(self, doc: HealthcareDocument) -> List[DocumentChunk]:
        """Segments one HealthcareDocument into multiple metadata-tagged chunks."""
        chunks: List[DocumentChunk] = []
        
        # Split document by markdown headings: ## or ###
        sections = re.split(r"(?m)^(?=##\s+)", doc.text)
        chunk_idx = 0

        for sec in sections:
            sec_clean = sec.strip()
            if not sec_clean:
                continue

            # Extract section name if line starts with ##
            lines = sec_clean.split("\n")
            section_title = "Overview"
            if lines[0].startswith("##"):
                section_title = lines[0].replace("#", "").strip()
                content = "\n".join(lines[1:]).strip()
            else:
                content = sec_clean

            if not content:
                continue

            # Split content into paragraphs
            paragraphs = [p.strip() for p in content.split("\n\n") if p.strip()]
            current_words: List[str] = []
            
            for para in paragraphs:
                para_words = para.split()
                if not para_words:
                    continue

                if len(current_words) + len(para_words) <= self.max_chunk_words:
                    current_words.extend(para_words)
                else:
                    if current_words:
                        chunk_text = " ".join(current_words)
                        chunk_id = f"{doc.doc_id}_chunk_{chunk_idx:04d}"
                        chunks.append(DocumentChunk(
                            chunk_id=chunk_id,
                            document_id=doc.doc_id,
                            document_name=doc.file_path.name,
                            title=doc.title,
                            source=doc.source,
                            section=section_title,
                            text=chunk_text,
                            word_count=len(current_words)
                        ))
                        chunk_idx += 1
                        
                        # Apply overlap
                        current_words = current_words[-self.overlap_words:] + para_words
                    else:
                        # Single large paragraph > max_chunk_words, slice into parts
                        for i in range(0, len(para_words), self.max_chunk_words - self.overlap_words):
                            slice_words = para_words[i:i + self.max_chunk_words]
                            chunk_text = " ".join(slice_words)
                            chunk_id = f"{doc.doc_id}_chunk_{chunk_idx:04d}"
                            chunks.append(DocumentChunk(
                                chunk_id=chunk_id,
                                document_id=doc.doc_id,
                                document_name=doc.file_path.name,
                                title=doc.title,
                                source=doc.source,
                                section=section_title,
                                text=chunk_text,
                                word_count=len(slice_words)
                            ))
                            chunk_idx += 1
                        current_words = []

            if current_words:
                chunk_text = " ".join(current_words)
                chunk_id = f"{doc.doc_id}_chunk_{chunk_idx:04d}"
                chunks.append(DocumentChunk(
                    chunk_id=chunk_id,
                    document_id=doc.doc_id,
                    document_name=doc.file_path.name,
                    title=doc.title,
                    source=doc.source,
                    section=section_title,
                    text=chunk_text,
                    word_count=len(current_words)
                ))
                chunk_idx += 1

        logger.info(f"Document '{doc.doc_id}' chunked into {len(chunks)} semantic segments.")
        return chunks

    def chunk_all(self, docs: List[HealthcareDocument], save_path: Optional[Path] = None) -> List[DocumentChunk]:
        """Chunks multiple documents and optionally writes processed chunks to JSON."""
        all_chunks: List[DocumentChunk] = []
        for doc in docs:
            all_chunks.extend(self.chunk_document(doc))

        target_file = save_path or CHUNKS_FILE
        target_file.parent.mkdir(parents=True, exist_ok=True)
        with open(target_file, "w", encoding="utf-8") as f:
            json.dump([c.to_dict() for c in all_chunks], f, indent=2)
        logger.info(f"Saved total {len(all_chunks)} chunks to {target_file}")

        return all_chunks
