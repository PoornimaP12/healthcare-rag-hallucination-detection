"""Trusted Medical Website-Based Healthcare RAG System.

Provides domain-restricted medical evidence discovery, safe HTTPS content fetching,
in-memory passage extraction & ranking, claim-level semantic entailment verification,
redesigned Dynamic Bayesian Network (DBN) risk assessment, and adaptive correction.
"""

from .pipeline import WebsiteHealthcareRAGPipeline
from .sources import APPROVED_MEDICAL_DOMAINS, is_approved_domain

__all__ = [
    "WebsiteHealthcareRAGPipeline",
    "APPROVED_MEDICAL_DOMAINS",
    "is_approved_domain",
]
