"""Domain-restricted medical web search engine across approved health sources.

Integrates:
1. MedlinePlus Official Health Topics API (National Library of Medicine / NIH)
2. PubMed E-Utilities API (NCBI / NLM)
3. WHO Fact Sheets & Guidelines (World Health Organization)
4. NHS Health A-Z Conditions (National Health Service UK)
5. NIDDK & NIH Clinical Topic Discovery

Enforces strict domain allowlisting. Never generates fake URLs or synthetic domains.
"""

from __future__ import annotations

import re
from typing import Dict, List, Optional, Set
from urllib.parse import quote_plus
import xml.etree.ElementTree as ET

import requests

from .cache import GLOBAL_WEB_CACHE, WebEvidenceCache
from .sources import is_approved_domain, extract_domain
from utils.logging_config import get_logger

logger = get_logger(__name__)

# Search endpoints
MEDLINEPLUS_API_ENDPOINT = "https://wsearch.nlm.nih.gov/ws/query"
PUBMED_ESEARCH_ENDPOINT = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi"


class MedicalWebSearchEngine:
    """Discovers relevant official web pages across approved medical domains."""

    def __init__(
        self,
        cache: Optional[WebEvidenceCache] = None,
        timeout: int = 6,
    ):
        self.cache = cache or GLOBAL_WEB_CACHE
        self.timeout = timeout
        self.session = requests.Session()
        self.session.headers.update({
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Health-RAG/2.0 (Medical-Evidence-Search)"
        })

    def _extract_condition_term(self, query: str) -> str:
        """Extracts focused medical condition keyword phrases to query MedlinePlus and PubMed."""
        q_lower = query.lower()
        known_phrases = [
            "type 2 diabetes", "type 1 diabetes", "gestational diabetes",
            "high blood pressure", "chronic kidney disease", "kidney failure",
            "kidney disease", "kidney stones", "heart disease", "cardiovascular disease",
            "chest pain", "heart attack", "heart failure", "atrial fibrillation",
            "rheumatoid arthritis", "irritable bowel syndrome", "crohn's disease",
            "alzheimer's disease", "mental health", "eating disorders",
            "blood pressure", "weight loss"
        ]
        for phrase in known_phrases:
            if phrase in q_lower:
                return phrase

        stopwords = {
            "what", "which", "where", "when", "how", "who", "whom", "this",
            "that", "these", "those", "have", "has", "had", "does", "done",
            "common", "generally", "typically", "with", "from", "about", "are",
            "can", "for", "the", "and", "but", "tell", "explain", "please",
            "give", "show", "many", "much", "would", "could", "should", "main",
            "primary", "warning", "causes", "symptoms", "signs", "treatment"
        }
        tokens = re.findall(r"\b[a-zA-Z]{3,}\b", q_lower)
        content = [t for t in tokens if t not in stopwords]
        return " ".join(content) if content else query

    def search_medlineplus(self, query: str, max_results: int = 4) -> List[Dict[str, str]]:
        """Queries the official MedlinePlus / NLM search web service with condition optimization."""
        results = []
        # Try focused condition term first for exact official health topic matching
        focused_term = self._extract_condition_term(query)
        terms_to_try = [focused_term]
        if focused_term.lower() != query.lower().strip():
            terms_to_try.append(query.strip())

        seen_urls = set()
        for term in terms_to_try:
            if len(results) >= max_results:
                break
            try:
                params = {
                    "db": "healthTopics",
                    "term": term,
                    "retmax": str(max_results),
                }
                res = self.session.get(
                    MEDLINEPLUS_API_ENDPOINT,
                    params=params,
                    timeout=self.timeout
                )
                if res.status_code == 200 and res.content:
                    root = ET.fromstring(res.content)
                    for doc in root.findall(".//document"):
                        url = doc.attrib.get("url", "").strip()
                        if url and url not in seen_urls and is_approved_domain(url):
                            seen_urls.add(url)
                            title_elem = doc.find(".//content[@name='title']")
                            title = title_elem.text.strip() if (title_elem is not None and title_elem.text) else "MedlinePlus Health Topic"
                            title = re.sub(r"<[^>]+>", "", title).strip()
                            results.append({
                                "url": url,
                                "title": title,
                                "domain": "medlineplus.gov",
                                "source_type": "official_guidance"
                            })
                            if len(results) >= max_results:
                                break
            except Exception as exc:
                logger.warning(f"MedlinePlus search error for '{term}': {exc}")

        return results

    def search_pubmed(self, query: str, max_results: int = 3) -> List[Dict[str, str]]:
        """Queries NCBI PubMed E-Utilities to discover relevant peer-reviewed biomedical literature."""
        results = []
        try:
            params = {
                "db": "pubmed",
                "term": f"{query.strip()} AND (clinical trial[Filter] OR review[Filter] OR guideline[Filter] OR humans[Filter])",
                "retmode": "json",
                "retmax": str(max_results),
                "sort": "relevance",
            }
            res = self.session.get(
                PUBMED_ESEARCH_ENDPOINT,
                params=params,
                timeout=self.timeout
            )
            if res.status_code == 200:
                data = res.json()
                id_list = data.get("esearchresult", {}).get("idlist", [])
                for pmid in id_list:
                    url = f"https://pubmed.ncbi.nlm.nih.gov/{pmid}/"
                    if is_approved_domain(url):
                        results.append({
                            "url": url,
                            "title": f"PubMed Study PMID:{pmid}",
                            "domain": "pubmed.ncbi.nlm.nih.gov",
                            "source_type": "scientific_literature"
                        })
        except Exception as exc:
            logger.warning(f"PubMed search error for '{query}': {exc}")

        return results

    def search_who_topics(self, query: str) -> List[Dict[str, str]]:
        """Matches clinical query terms to official World Health Organization fact sheets."""
        results = []
        # Key terms mapping to verified WHO fact sheets
        q_clean = query.lower()
        topic_slugs = {
            "diabetes": "diabetes",
            "hypertension": "hypertension",
            "blood pressure": "hypertension",
            "asthma": "asthma",
            "cancer": "cancer",
            "cardiovascular": "cardiovascular-diseases-(cvds)",
            "heart disease": "cardiovascular-diseases-(cvds)",
            "stroke": "stroke",
            "depression": "depression",
            "mental disorder": "mental-disorders",
            "tuberculosis": "tuberculosis",
            "malaria": "malaria",
            "pneumonia": "pneumonia",
            "copd": "chronic-obstructive-pulmonary-disease-(copd)",
            "dementia": "dementia",
            "alzheimer": "dementia",
            "hepatitis": "hepatitis-b",
            "obesity": "obesity-and-overweight",
            "overweight": "obesity-and-overweight",
            "kidney": "chronic-kidney-disease",
            "cholesterol": "cardiovascular-diseases-(cvds)",
            "headache": "headache-disorders",
            "migraine": "headache-disorders",
            "epilepsy": "epilepsy",
        }

        matched_slugs = set()
        for term, slug in topic_slugs.items():
            if term in q_clean:
                matched_slugs.add(slug)

        for slug in list(matched_slugs)[:2]:
            url = f"https://www.who.int/news-room/fact-sheets/detail/{slug}"
            results.append({
                "url": url,
                "title": f"WHO Fact Sheet: {slug.replace('-', ' ').title()}",
                "domain": "who.int",
                "source_type": "official_guidance"
            })

        return results

    def search_nhs_conditions(self, query: str) -> List[Dict[str, str]]:
        """Matches clinical query terms to official NHS UK condition guides."""
        results = []
        q_clean = query.lower()
        nhs_conditions = {
            "diabetes": "diabetes",
            "type 1 diabetes": "type-1-diabetes",
            "type 2 diabetes": "type-2-diabetes",
            "high blood pressure": "high-blood-pressure-hypertension",
            "hypertension": "high-blood-pressure-hypertension",
            "asthma": "asthma",
            "chest pain": "chest-pain",
            "heart attack": "heart-attack",
            "stroke": "stroke",
            "depression": "clinical-depression",
            "anxiety": "generalised-anxiety-disorder",
            "chronic kidney disease": "chronic-kidney-disease",
            "kidney stones": "kidney-stones",
            "hypothyroidism": "underactive-thyroid-hypothyroidism",
            "hyperthyroidism": "overactive-thyroid-hyperthyroidism",
            "headache": "headaches",
            "migraine": "migraine",
            "pneumonia": "pneumonia",
            "bronchitis": "bronchitis",
            "fever": "high-temperature-fever-in-adults",
        }

        matched = set()
        for term, slug in nhs_conditions.items():
            if term in q_clean:
                matched.add(slug)

        for slug in list(matched)[:2]:
            url = f"https://www.nhs.uk/conditions/{slug}/"
            results.append({
                "url": url,
                "title": f"NHS Condition Guide: {slug.replace('-', ' ').title()}",
                "domain": "nhs.uk",
                "source_type": "clinical_practice"
            })

        return results

    def discover_pages(self, query: str, max_pages: int = 6) -> List[Dict[str, str]]:
        """Runs multi-source discovery across approved medical domains.
        
        Returns deduplicated, allowlist-verified page candidate descriptors.
        """
        clean_q = query.strip()
        if not clean_q:
            return []

        # Check search cache
        cache_key = f"search:{clean_q.lower()}"
        cached = self.cache.get(cache_key)
        if cached is not None:
            return cached

        candidates: List[Dict[str, str]] = []
        seen_urls: Set[str] = set()

        def add_candidate(item: Dict[str, str]):
            url = item.get("url", "").strip()
            if url and url not in seen_urls and is_approved_domain(url):
                seen_urls.add(url)
                candidates.append(item)

        # 1. MedlinePlus official API search (Primary patient & clinician guidance)
        medline_results = self.search_medlineplus(clean_q, max_results=4)
        for r in medline_results:
            add_candidate(r)

        # 2. WHO Fact Sheets
        who_results = self.search_who_topics(clean_q)
        for r in who_results:
            add_candidate(r)

        # 3. NHS Condition Guides
        nhs_results = self.search_nhs_conditions(clean_q)
        for r in nhs_results:
            add_candidate(r)

        # 4. PubMed Peer-Reviewed Literature (Research validation)
        pubmed_results = self.search_pubmed(clean_q, max_results=3)
        for r in pubmed_results:
            add_candidate(r)

        # If specific disease terms match NIDDK
        if any(t in clean_q.lower() for t in ["kidney", "renal", "diabetes", "digestive", "urinary"]):
            niddk_url = "https://www.niddk.nih.gov/health-information/kidney-disease" if "kidney" in clean_q.lower() else "https://www.niddk.nih.gov/health-information/diabetes"
            add_candidate({
                "url": niddk_url,
                "title": "NIDDK Health Information",
                "domain": "niddk.nih.gov",
                "source_type": "specialized_clinical"
            })

        selected = candidates[:max_pages]
        self.cache.set(cache_key, selected, ttl_seconds=3600)
        logger.info(f"Discovered {len(selected)} verified medical URLs for query '{clean_q}': {[c['url'] for c in selected]}")
        return selected
