"""Secure, domain-restricted HTTPS medical web page fetcher and content extractor.

Features:
- Enforces strict HTTPS allowlisting on every request and every redirect hop.
- Safe request timeouts, size limits, headers, and error handling.
- Extracts clean medical text, titles, canonical URLs, and publication dates using BeautifulSoup.
- Integrates with TTL cache.
- Never fabricates or hallucinates source metadata.
"""

from __future__ import annotations

from dataclasses import dataclass, asdict
from datetime import datetime, timezone
import re
from typing import Dict, List, Optional, Tuple
from urllib.parse import urljoin, urlparse

import bs4
import requests

from .cache import GLOBAL_WEB_CACHE, WebEvidenceCache
from .sources import extract_domain, is_approved_domain
from utils.logging_config import get_logger

logger = get_logger(__name__)

# Request limits
DEFAULT_TIMEOUT_SECONDS = 7
MAX_PAGE_BYTES = 2 * 1024 * 1024  # 2 MB limit
DEFAULT_USER_AGENT = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36 "
    "(Health-RAG-Research-Agent/2.0; Academic-Medical-Verification)"
)


@dataclass
class FetchedMedicalPage:
    """Represents a successfully fetched and parsed medical web page."""
    url: str
    canonical_url: str
    domain: str
    title: str
    text: str
    published_date: Optional[str]
    retrieved_at: str
    status_code: int
    success: bool
    error_message: Optional[str] = None
    is_cached: bool = False

    def to_dict(self) -> Dict:
        return asdict(self)


class MedicalPageFetcher:
    """Fetches and extracts clean medical text from approved HTTPS domains."""

    def __init__(
        self,
        timeout: int = DEFAULT_TIMEOUT_SECONDS,
        cache: Optional[WebEvidenceCache] = None,
        max_bytes: int = MAX_PAGE_BYTES,
    ):
        self.timeout = timeout
        self.cache = cache or GLOBAL_WEB_CACHE
        self.max_bytes = max_bytes
        self.session = requests.Session()
        self.session.headers.update({
            "User-Agent": DEFAULT_USER_AGENT,
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            "Accept-Language": "en-US,en;q=0.9",
        })

    def _extract_title(self, soup: bs4.BeautifulSoup, default: str = "") -> str:
        """Extracts cleanest page title."""
        # 1. og:title
        og_title = soup.find("meta", property="og:title")
        if og_title and og_title.get("content"):
            return og_title["content"].strip()

        # 2. <title> tag
        if soup.title and soup.title.string:
            title_text = soup.title.string.strip()
            # Clean common suffixes like " - MedlinePlus", " | WHO"
            title_text = re.sub(r"\s*[\|\-–—]\s*(WHO|MedlinePlus|NHS|NIH|NIDDK|PubMed).*$", "", title_text, flags=re.IGNORECASE)
            return title_text.strip() or soup.title.string.strip()

        # 3. <h1>
        h1 = soup.find("h1")
        if h1:
            return h1.get_text(strip=True)

        return default

    def _extract_canonical_url(self, soup: bs4.BeautifulSoup, fallback_url: str) -> str:
        """Extracts canonical URL if declared and valid."""
        link = soup.find("link", rel=lambda r: r and "canonical" in r.lower())
        if link and link.get("href"):
            canonical = link["href"].strip()
            if canonical.startswith("/"):
                canonical = urljoin(fallback_url, canonical)
            if is_approved_domain(canonical):
                return canonical
        return fallback_url

    def _extract_published_date(self, soup: bs4.BeautifulSoup, raw_html: str) -> Optional[str]:
        """Extracts publication or last-reviewed date when explicitly available."""
        # Check meta tags
        meta_candidates = [
            ("meta", {"property": "article:published_time"}),
            ("meta", {"property": "article:modified_time"}),
            ("meta", {"name": "dc.date"}),
            ("meta", {"name": "dc.date.issued"}),
            ("meta", {"name": "date"}),
            ("meta", {"name": "last-modified"}),
        ]
        for tag_name, attrs in meta_candidates:
            tag = soup.find(tag_name, attrs)
            if tag and tag.get("content"):
                date_val = tag["content"].strip()
                if len(date_val) >= 4:
                    # Return ISO date or year-month-day
                    return date_val.split("T")[0]

        # Check common textual date markers on official sites
        # Examples: "Page last reviewed: 12 March 2024", "Updated: October 2023", "Published: 2022"
        date_patterns = [
            r"(?:page\s+last\s+reviewed|last\s+reviewed|last\s+updated|updated|published)\s*[:\-–]\s*([0-9]{1,2}\s+[A-Za-z]+\s+[0-9]{4})",
            r"(?:page\s+last\s+reviewed|last\s+reviewed|last\s+updated|updated|published)\s*[:\-–]\s*([A-Za-z]+\s+[0-9]{1,2},?\s+[0-9]{4})",
            r"(?:page\s+last\s+reviewed|last\s+reviewed|last\s+updated|updated|published)\s*[:\-–]\s*([A-Za-z]+\s+[0-9]{4})",
        ]
        text_snippet = soup.get_text(separator=" ", strip=True)[:4000]
        for pat in date_patterns:
            match = re.search(pat, text_snippet, flags=re.IGNORECASE)
            if match:
                return match.group(1).strip()

        return None

    def _extract_clean_text(self, soup: bs4.BeautifulSoup) -> str:
        """Extracts readable, high-information medical prose and removes boilerplate."""
        # Decompose non-content elements
        for element in soup.find_all([
            "script", "style", "noscript", "header", "footer", "nav",
            "aside", "iframe", "form", "svg", "button", "input", "select"
        ]):
            element.decompose()

        # Prefer main semantic container if present
        main_container = (
            soup.find("main")
            or soup.find("article")
            or soup.find(role="main")
            or soup.find("div", class_=lambda c: c and any(k in str(c).lower() for k in ["main-content", "article-body", "page-content", "topic-content"]))
            or soup.body
            or soup
        )

        # Extract paragraphs, headings, and list items
        blocks = []
        for tag in main_container.find_all(["h1", "h2", "h3", "h4", "p", "li"]):
            txt = tag.get_text(separator=" ", strip=True)
            if len(txt) < 20:
                continue
            # Skip common navigation phrases
            low = txt.lower()
            if any(skip in low for skip in [
                "cookie policy", "terms of use", "privacy policy", "all rights reserved",
                "subscribe to our newsletter", "follow us on", "back to top"
            ]):
                continue
            blocks.append(txt)

        if not blocks:
            # Fallback to general get_text
            raw_text = main_container.get_text(separator="\n", strip=True)
            lines = [l.strip() for l in raw_text.splitlines() if len(l.strip()) >= 25]
            blocks = lines

        return "\n\n".join(blocks)

    def fetch_page(self, url: str) -> FetchedMedicalPage:
        """Fetches a medical web page with domain allowlist and redirect validation."""
        clean_url = url.strip()
        timestamp = datetime.now(timezone.utc).isoformat()

        # Step 1: Strict initial URL allowlist validation
        if not is_approved_domain(clean_url):
            logger.warning(f"Rejected unapproved URL fetch attempt: {clean_url}")
            return FetchedMedicalPage(
                url=clean_url,
                canonical_url=clean_url,
                domain=extract_domain(clean_url),
                title="Unauthorized Domain",
                text="",
                published_date=None,
                retrieved_at=timestamp,
                status_code=403,
                success=False,
                error_message="Domain not in approved medical source allowlist.",
            )

        # Step 2: Check cache
        cached = self.cache.get(clean_url)
        if cached is not None:
            cached_page: FetchedMedicalPage = cached
            cached_page.is_cached = True
            return cached_page

        # Step 3: Execute safe HTTP GET with redirect tracking
        try:
            response = self.session.get(
                clean_url,
                timeout=self.timeout,
                allow_redirects=True,
                stream=True
            )

            # Validate EVERY hop in the redirect history
            for hop in response.history:
                if not is_approved_domain(hop.url):
                    logger.warning(f"Security Alert: Redirected through unapproved domain {hop.url}")
                    return FetchedMedicalPage(
                        url=clean_url,
                        canonical_url=response.url,
                        domain=extract_domain(response.url),
                        title="Redirect Security Error",
                        text="",
                        published_date=None,
                        retrieved_at=timestamp,
                        status_code=403,
                        success=False,
                        error_message=f"Redirect chain bypassed domain allowlist to {hop.url}",
                    )

            # Validate final redirected URL
            if not is_approved_domain(response.url):
                logger.warning(f"Security Alert: Final URL redirected to unapproved domain: {response.url}")
                return FetchedMedicalPage(
                    url=clean_url,
                    canonical_url=response.url,
                    domain=extract_domain(response.url),
                    title="Redirect Security Error",
                    text="",
                    published_date=None,
                    retrieved_at=timestamp,
                    status_code=403,
                    success=False,
                    error_message=f"Final destination {response.url} is not an approved medical domain.",
                )

            # Check status code
            if response.status_code != 200:
                logger.warning(f"HTTP {response.status_code} for {clean_url}")
                return FetchedMedicalPage(
                    url=clean_url,
                    canonical_url=response.url,
                    domain=extract_domain(response.url),
                    title=f"HTTP Error {response.status_code}",
                    text="",
                    published_date=None,
                    retrieved_at=timestamp,
                    status_code=response.status_code,
                    success=False,
                    error_message=f"Server returned HTTP status {response.status_code}",
                )

            # Read content with max size limit
            content_bytes = bytearray()
            for chunk in response.iter_content(chunk_size=8192):
                content_bytes.extend(chunk)
                if len(content_bytes) > self.max_bytes:
                    logger.warning(f"Page exceeded size limit ({len(content_bytes)} bytes): {clean_url}")
                    break

            # Decode text
            encoding = response.encoding or "utf-8"
            raw_html = content_bytes.decode(encoding, errors="replace")

            # Parse HTML
            soup = bs4.BeautifulSoup(raw_html, "html.parser")

            title = self._extract_title(soup, default=extract_domain(response.url))
            canonical_url = self._extract_canonical_url(soup, fallback_url=response.url)
            published_date = self._extract_published_date(soup, raw_html)
            clean_text = self._extract_clean_text(soup)

            domain = extract_domain(canonical_url)

            page = FetchedMedicalPage(
                url=clean_url,
                canonical_url=canonical_url,
                domain=domain,
                title=title,
                text=clean_text,
                published_date=published_date,
                retrieved_at=timestamp,
                status_code=200,
                success=True,
                error_message=None,
                is_cached=False,
            )

            # Store in cache
            self.cache.set(clean_url, page)
            logger.info(f"Successfully fetched & parsed {domain} page: '{title}' ({len(clean_text)} chars)")
            return page

        except requests.exceptions.Timeout:
            logger.warning(f"Request timeout after {self.timeout}s: {clean_url}")
            return FetchedMedicalPage(
                url=clean_url,
                canonical_url=clean_url,
                domain=extract_domain(clean_url),
                title="Request Timeout",
                text="",
                published_date=None,
                retrieved_at=timestamp,
                status_code=408,
                success=False,
                error_message=f"Network request timed out after {self.timeout} seconds.",
            )
        except requests.exceptions.RequestException as exc:
            logger.warning(f"Network error fetching {clean_url}: {exc}")
            return FetchedMedicalPage(
                url=clean_url,
                canonical_url=clean_url,
                domain=extract_domain(clean_url),
                title="Network Error",
                text="",
                published_date=None,
                retrieved_at=timestamp,
                status_code=500,
                success=False,
                error_message=f"Network error: {str(exc)}",
            )
        except Exception as exc:
            logger.error(f"Error parsing page {clean_url}: {exc}", exc_info=True)
            return FetchedMedicalPage(
                url=clean_url,
                canonical_url=clean_url,
                domain=extract_domain(clean_url),
                title="Parsing Error",
                text="",
                published_date=None,
                retrieved_at=timestamp,
                status_code=500,
                success=False,
                error_message=f"Failed to parse content: {str(exc)}",
            )
