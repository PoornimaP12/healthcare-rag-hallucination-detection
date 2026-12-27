"""In-memory passage chunking, extraction, and formatting for web-retrieved medical evidence.

Transforms live FetchedMedicalPage objects into discrete semantic passages
without touching any local FAISS index or local stored knowledge chunks.
Preserves canonical URLs, domain attribution, publication dates, and retrieval timestamps.
"""

from __future__ import annotations

from dataclasses import dataclass, asdict
import re
from typing import Dict, List, Optional

from .fetcher import FetchedMedicalPage
from utils.logging_config import get_logger

logger = get_logger(__name__)


@dataclass
class WebEvidencePassage:
    """Represents a discrete evidence passage extracted from a live web page."""
    rank: int
    chunk_id: str
    document_id: str
    document_name: str
    title: str
    source: str
    section: str
    text: str
    score: float
    url: str
    domain: str
    published_date: Optional[str]
    retrieved_at: str
    retrieval_status: str = "SUCCESS"

    def to_dict(self) -> Dict:
        return asdict(self)


class PassageExtractor:
    """Splits raw web page text into clean, focused semantic passages in memory."""

    def __init__(self, target_words: int = 120, overlap_words: int = 25):
        self.target_words = target_words
        self.overlap_words = overlap_words

    def extract_passages_from_page(self, page: FetchedMedicalPage) -> List[WebEvidencePassage]:
        """Extracts candidate passages from a fetched medical web page."""
        if not page.success or not page.text.strip():
            return []

        # Split text into paragraphs
        raw_paragraphs = [p.strip() for p in page.text.split("\n\n") if len(p.strip()) >= 40]
        if not raw_paragraphs:
            raw_paragraphs = [page.text.strip()]

        passages: List[WebEvidencePassage] = []
        domain_tag = page.domain.split(".")[0].replace("-", "_")

        current_words: List[str] = []
        current_section = "Overview"
        passage_idx = 1

        for para in raw_paragraphs:
            # Check if paragraph looks like a subheading
            if len(para) < 60 and (para.endswith(":") or para.isupper() or not para.endswith(".")):
                current_section = para.rstrip(":").strip()
                continue

            words = para.split()
            current_words.extend(words)

            if len(current_words) >= self.target_words:
                passage_text = " ".join(current_words).strip()
                passages.append(
                    WebEvidencePassage(
                        rank=0,  # Will be assigned during ranking
                        chunk_id=f"web_{domain_tag}_{passage_idx}",
                        document_id=f"doc_{domain_tag}_{abs(hash(page.canonical_url)) % 10000}",
                        document_name=page.title,
                        title=page.title,
                        source=page.domain,
                        section=current_section,
                        text=passage_text,
                        score=0.0,
                        url=page.canonical_url,
                        domain=page.domain,
                        published_date=page.published_date,
                        retrieved_at=page.retrieved_at,
                        retrieval_status="SUCCESS",
                    )
                )
                passage_idx += 1
                # Retain overlap words
                current_words = current_words[-self.overlap_words:]

        # Catch trailing words if any words exist
        if current_words:
            passage_text = " ".join(current_words).strip()
            if len(passage_text.split()) >= 15:
                passages.append(
                    WebEvidencePassage(
                        rank=0,
                        chunk_id=f"web_{domain_tag}_{passage_idx}",
                        document_id=f"doc_{domain_tag}_{abs(hash(page.canonical_url)) % 10000}",
                        document_name=page.title,
                        title=page.title,
                        source=page.domain,
                        section=current_section,
                        text=passage_text,
                        score=0.0,
                        url=page.canonical_url,
                        domain=page.domain,
                        published_date=page.published_date,
                        retrieved_at=page.retrieved_at,
                        retrieval_status="SUCCESS",
                    )
                )

        # Fallback if no passages extracted but page text has >= 15 words
        if not passages and len(page.text.split()) >= 15:
            passages.append(
                WebEvidencePassage(
                    rank=0,
                    chunk_id=f"web_{domain_tag}_1",
                    document_id=f"doc_{domain_tag}_{abs(hash(page.canonical_url)) % 10000}",
                    document_name=page.title,
                    title=page.title,
                    source=page.domain,
                    section="Overview",
                    text=page.text.strip(),
                    score=0.0,
                    url=page.canonical_url,
                    domain=page.domain,
                    published_date=page.published_date,
                    retrieved_at=page.retrieved_at,
                    retrieval_status="SUCCESS",
                )
            )

        logger.info(f"Extracted {len(passages)} in-memory passages from {page.domain} ('{page.title}')")
        return passages

    def extract_all(self, pages: List[FetchedMedicalPage]) -> List[WebEvidencePassage]:
        """Extracts passages across all fetched web pages."""
        all_passages: List[WebEvidencePassage] = []
        for page in pages:
            all_passages.extend(self.extract_passages_from_page(page))
        return all_passages
