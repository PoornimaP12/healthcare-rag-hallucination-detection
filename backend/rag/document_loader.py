"""Document loader for healthcare clinical guidance texts.

Scans the documents directory, cleans text, extracts metadata,
and prepares raw documents for chunking and vector indexing.
"""

from __future__ import annotations

import re
from pathlib import Path
from typing import Dict, List, Optional

from config import DOCUMENTS_DIR
from utils.logging_config import get_logger

logger = get_logger(__name__)


class HealthcareDocument:
    """Represents a validated healthcare source document."""

    def __init__(self, doc_id: str, title: str, source: str, text: str, file_path: Path):
        self.doc_id = doc_id
        self.title = title
        self.source = source
        self.text = text
        self.file_path = file_path

    def to_dict(self) -> Dict:
        return {
            "doc_id": self.doc_id,
            "title": self.title,
            "source": self.source,
            "length_chars": len(self.text),
            "file_path": str(self.file_path),
        }


def clean_text(raw_text: str) -> str:
    """Normalizes whitespace and removes irregular non-ASCII formatting artifacts."""
    # Replace non-breaking spaces and unusual whitespace
    text = re.sub(r"[\r\t\f\v]", " ", raw_text)
    # Collapse multiple consecutive blank lines into double newline
    text = re.sub(r"\n\s*\n\s*\n+", "\n\n", text)
    # Remove leading/trailing line whitespace
    lines = [line.strip() for line in text.split("\n")]
    return "\n".join(lines).strip()


def parse_document_header(text: str, fallback_title: str) -> tuple[str, str]:
    """Extracts title and source provenance from top lines if present."""
    title = fallback_title
    source = "Authoritative Healthcare Clinical Guidelines"
    
    for line in text.split("\n")[:5]:
        line_clean = line.strip()
        if line_clean.startswith("# "):
            title = line_clean[2:].strip()
        elif line_clean.lower().startswith("source:"):
            source = line_clean[7:].strip()
            
    return title, source


class DocumentLoader:
    """Loads and standardizes clinical documents from disk."""

    def __init__(self, documents_dir: Optional[Path] = None):
        self.documents_dir = documents_dir or DOCUMENTS_DIR

    def load_documents(self) -> List[HealthcareDocument]:
        """Scans directory and loads all .txt and .md healthcare guidelines."""
        docs: List[HealthcareDocument] = []
        if not self.documents_dir.exists():
            logger.warning(f"Documents directory {self.documents_dir} does not exist.")
            return docs

        files = sorted(list(self.documents_dir.glob("*.txt")) + list(self.documents_dir.glob("*.md")))
        logger.info(f"Discovered {len(files)} clinical guideline files in {self.documents_dir}")

        for f in files:
            try:
                raw_text = f.read_text(encoding="utf-8")
                cleaned = clean_text(raw_text)
                if not cleaned:
                    continue

                fallback_title = f.stem.replace("_", " ").title()
                title, source = parse_document_header(cleaned, fallback_title)
                doc_id = f"doc_{f.stem}"

                doc = HealthcareDocument(
                    doc_id=doc_id,
                    title=title,
                    source=source,
                    text=cleaned,
                    file_path=f
                )
                docs.append(doc)
                logger.debug(f"Loaded {doc_id} ('{title}') - {len(cleaned)} characters.")
            except Exception as exc:
                logger.error(f"Failed loading {f}: {exc}")

        return docs
