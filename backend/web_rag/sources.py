"""Approved trusted medical domains and security validation rules.

Enforces strict domain allowlisting and canonical URL validation.
Only the specified official health organizations and research databases are permitted:
- World Health Organization: who.int
- MedlinePlus: medlineplus.gov
- National Institutes of Health: nih.gov
- National Institute of Diabetes and Digestive and Kidney Diseases: niddk.nih.gov
- NHS: nhs.uk
- PubMed: pubmed.ncbi.nlm.nih.gov
"""

from __future__ import annotations

import re
from typing import Dict, List, Optional, Set
from urllib.parse import urlparse

# Base approved root domains
APPROVED_MEDICAL_DOMAINS: Set[str] = {
    "who.int",
    "medlineplus.gov",
    "nih.gov",
    "niddk.nih.gov",
    "nhs.uk",
    "pubmed.ncbi.nlm.nih.gov",
}

# Domain metadata and authority profiles
DOMAIN_PROFILES: Dict[str, Dict[str, str]] = {
    "who.int": {
        "name": "World Health Organization",
        "category": "Global Public Health Guidance",
        "description": "International health guidelines, global disease surveillance, and fact sheets.",
        "authority_weight": "0.95",
    },
    "medlineplus.gov": {
        "name": "MedlinePlus (National Library of Medicine)",
        "category": "Patient-Facing Health Information",
        "description": "Trusted consumer health topics, symptoms, prevention, and medical encyclopedias.",
        "authority_weight": "0.95",
    },
    "nih.gov": {
        "name": "National Institutes of Health",
        "category": "Biomedical Research & Clinical Guidelines",
        "description": "Official US biomedical research institute topics and clinical trial evidence.",
        "authority_weight": "0.90",
    },
    "niddk.nih.gov": {
        "name": "National Institute of Diabetes and Digestive and Kidney Diseases",
        "category": "Specialized Clinical Guidance",
        "description": "Authoritative information on diabetes, kidney disease, endocrinology, and metabolic disorders.",
        "authority_weight": "0.95",
    },
    "nhs.uk": {
        "name": "National Health Service (UK)",
        "category": "Clinical Practice & Patient Care",
        "description": "Evidence-based condition guides, symptoms, and clinical advice.",
        "authority_weight": "0.90",
    },
    "pubmed.ncbi.nlm.nih.gov": {
        "name": "PubMed (NCBI / NLM)",
        "category": "Biomedical Literature & Clinical Studies",
        "description": "Peer-reviewed scientific abstracts and literature. Evaluated as research evidence, not definitive clinical guidance.",
        "authority_weight": "0.80",
    },
}


def extract_domain(url: str) -> str:
    """Extracts lowercase normalized netloc/hostname from URL."""
    try:
        parsed = urlparse(url.strip())
        host = (parsed.netloc or parsed.path).split(":")[0].lower()
        return host
    except Exception:
        return ""


def is_approved_domain(url_or_host: str) -> bool:
    """Validates whether a URL or hostname belongs strictly to the approved allowlist.
    
    Accepts exact domains and valid subdomains (e.g. 'www.who.int', 'eutils.ncbi.nlm.nih.gov',
    'wsearch.nlm.nih.gov', 'www.niddk.nih.gov', 'www.nhs.uk').
    Rejects HTTP (HTTPS required for external fetching), external domains, IP addresses, and bypass attempts.
    """
    if not url_or_host:
        return False

    raw = url_or_host.strip()
    if raw.startswith("http://"):
        return False  # Insecure protocol rejected

    # Parse hostname
    if "://" in raw:
        parsed = urlparse(raw)
        if parsed.scheme.lower() != "https":
            return False
        host = parsed.netloc.split(":")[0].lower()
    else:
        host = raw.split("/")[0].split(":")[0].lower()

    if not host:
        return False

    # Check against approved domains and subdomains
    for approved in APPROVED_MEDICAL_DOMAINS:
        if host == approved or host.endswith("." + approved):
            return True

    # Special handling for NLM / NCBI services that host MedlinePlus / PubMed APIs
    if host in {"wsearch.nlm.nih.gov", "eutils.ncbi.nlm.nih.gov", "ncbi.nlm.nih.gov"}:
        return True

    return False


def get_domain_profile(url_or_host: str) -> Dict[str, str]:
    """Retrieves metadata profile for an approved medical domain."""
    host = extract_domain(url_or_host)
    for domain, profile in DOMAIN_PROFILES.items():
        if host == domain or host.endswith("." + domain):
            return profile

    return {
        "name": host or "Medical Evidence Source",
        "category": "Medical Web Evidence",
        "description": "Retrieved medical web evidence.",
        "authority_weight": "0.75",
    }
