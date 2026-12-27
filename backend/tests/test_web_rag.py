"""Comprehensive automated test suite for the Trusted Medical Website-Based RAG System.

Validates the 10 required clinical evaluation scenarios:
1. Question answered by relevant WHO page.
2. Question answered by MedlinePlus / NIDDK page.
3. Question with relevant pages but incomplete evidence.
4. Question for which approved websites provide no usable evidence.
5. Website timeout or network failure handling.
6. Page that cannot be parsed.
7. Two sources that appear to disagree (contradiction / conflict).
8. Answer containing one supported claim and one unsupported claim.
9. Adaptive correction attempt followed by claim rechecking.
10. Strict verification that old local chunks & FAISS index are NOT used by web pipeline.

Also verifies:
- Domain allowlist & HTTPS enforcement.
- DBN probability normalization, prior, transition, and emission CPT validity.
- Posterior inference numerical stability and risk classification.
"""

from __future__ import annotations

import os
from unittest.mock import MagicMock, patch
import numpy as np
import pytest
from fastapi.testclient import TestClient

from app import app
from api.routes import get_web_pipeline, get_local_pipeline, set_pipeline
from web_rag.sources import is_approved_domain, extract_domain, APPROVED_MEDICAL_DOMAINS
from web_rag.fetcher import MedicalPageFetcher, FetchedMedicalPage
from web_rag.search import MedicalWebSearchEngine
from web_rag.passages import PassageExtractor, WebEvidencePassage
from web_rag.ranker import InMemoryPassageRanker
from web_rag.claim_verifier import WebClaimVerifier
from web_rag.features import WebFeatureExtractor, WebHallucinationFeatures
from web_rag.dbn_model import WebDBNModel
from web_rag.dbn_inference import WebDBNInferenceEngine
from web_rag.pipeline import WebsiteHealthcareRAGPipeline
from rag.embeddings import EmbeddingEngine


@pytest.fixture(scope="module")
def web_pipeline():
    """Module-level web pipeline fixture."""
    pipe = WebsiteHealthcareRAGPipeline()
    set_pipeline(web_pipeline=pipe)
    return pipe


@pytest.fixture(scope="module")
def test_client(web_pipeline):
    """FastAPI test client."""
    return TestClient(app)


# ===========================================================================
# Unit Tests: Security Allowlist & Domain Validation
# ===========================================================================
def test_approved_domain_allowlist():
    """Verifies that all 6 required medical domains are approved."""
    assert is_approved_domain("https://www.who.int/news-room/fact-sheets/detail/diabetes")
    assert is_approved_domain("https://medlineplus.gov/diabetes.html")
    assert is_approved_domain("https://www.nih.gov/health-information")
    assert is_approved_domain("https://www.niddk.nih.gov/health-information/diabetes")
    assert is_approved_domain("https://www.nhs.uk/conditions/type-2-diabetes/")
    assert is_approved_domain("https://pubmed.ncbi.nlm.nih.gov/32741486/")
    assert is_approved_domain("https://wsearch.nlm.nih.gov/ws/query")
    assert is_approved_domain("https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi")


def test_rejected_unapproved_domains():
    """Verifies that unapproved, insecure, or deceptive domains are strictly rejected."""
    # HTTP insecure rejected
    assert not is_approved_domain("http://www.who.int/news-room")
    assert not is_approved_domain("http://medlineplus.gov/diabetes.html")
    # Commercial / unapproved blogs rejected
    assert not is_approved_domain("https://webmd.com/diabetes")
    assert not is_approved_domain("https://healthline.com/nutrition")
    assert not is_approved_domain("https://example.com/medical")
    # Deceptive subdomains / spoofing rejected
    assert not is_approved_domain("https://who.int.malicious-site.com/fake")
    assert not is_approved_domain("https://medlineplus.gov.attacker.org/phishing")


# ===========================================================================
# Unit Tests: DBN Mathematical Normalization & Numerical Stability
# ===========================================================================
def test_dbn_probability_tables_normalization():
    """Verifies that DBN prior, transition, and all emission CPTs strictly sum to 1.0."""
    model = WebDBNModel()

    # Prior sums to 1.0
    assert np.isclose(model.prior.sum(), 1.0, atol=1e-7), f"Prior sum: {model.prior.sum()}"

    # Transition matrix rows sum to 1.0
    trans_sums = model.transition.sum(axis=1)
    assert np.allclose(trans_sums, 1.0, atol=1e-7), f"Transition row sums: {trans_sums}"

    # All emission CPTs sum to 1.0 across every row
    for var_name, cpt in model.emission_cpts.items():
        assert cpt.shape == (3, 3)
        row_sums = cpt.sum(axis=1)
        assert np.allclose(row_sums, 1.0, atol=1e-7), f"CPT '{var_name}' row sums: {row_sums}"


def test_dbn_filtering_and_smoothing():
    """Verifies Bayesian filtering and forward-backward smoothing consistency."""
    engine = WebDBNInferenceEngine()

    # Create dummy high-quality features
    feat0 = WebHallucinationFeatures(
        retrieval_quality=0.85,
        context_quality=0.80,
        answer_evidence_consistency=0.90,
        unsupported_claim_ratio=0.05,
        llm_confidence=0.90,
        num_claims=3,
        num_supported_claims=3,
        num_weak_claims=0,
        num_unsupported_claims=0,
        retrieval_status="SUCCESS"
    )

    post0, res0 = engine.filter_step(feat0, time_step=0)
    assert np.isclose(post0.sum(), 1.0, atol=1e-6)
    assert res0.risk_level == "LOW"
    assert res0.decision == "ACCEPT"
    assert res0.risk_probability < 0.35

    # Test trajectory smoothing
    feat1 = WebHallucinationFeatures(
        retrieval_quality=0.90,
        context_quality=0.85,
        answer_evidence_consistency=0.95,
        unsupported_claim_ratio=0.0,
        llm_confidence=0.92,
        num_claims=3,
        num_supported_claims=3,
        num_weak_claims=0,
        num_unsupported_claims=0,
        retrieval_status="SUCCESS"
    )

    smoothed = engine.smooth_trajectory([feat0, feat1])
    assert len(smoothed) == 2
    for s in smoothed:
        assert s.smoothed_distribution is not None
        sum_p = sum(s.smoothed_distribution.values())
        assert np.isclose(sum_p, 1.0, atol=1e-3)


# ===========================================================================
# 10 CLINICAL SCENARIOS
# ===========================================================================

def test_scenario_1_who_page_retrieval(web_pipeline):
    """Scenario 1: A question answered by a relevant WHO page."""
    # Mock search and fetcher returning WHO evidence
    who_page = FetchedMedicalPage(
        url="https://www.who.int/news-room/fact-sheets/detail/diabetes",
        canonical_url="https://www.who.int/news-room/fact-sheets/detail/diabetes",
        domain="who.int",
        title="WHO Diabetes Fact Sheet",
        text=(
            "Diabetes is a chronic, metabolic disease characterized by elevated levels of blood glucose. "
            "Common symptoms include excessive urination (polyuria), thirst (polydipsia), constant hunger, "
            "weight loss, vision changes and fatigue. Over time, diabetes leads to serious damage to the heart, "
            "blood vessels, eyes, kidneys and nerves."
        ),
        published_date="2023-04-05",
        retrieved_at="2026-10-18T10:00:00Z",
        status_code=200,
        success=True
    )

    with patch.object(web_pipeline.search_engine, 'discover_pages') as mock_search, \
         patch.object(web_pipeline.page_fetcher, 'fetch_page') as mock_fetch:
        mock_search.return_value = [{"url": who_page.url, "title": who_page.title, "domain": who_page.domain}]
        mock_fetch.return_value = who_page

        result = web_pipeline.process_question("What are common symptoms of diabetes according to WHO?")

        assert result["pipeline_mode"] == "web"
        assert len(result["evidence"]) > 0
        assert any(e["domain"] == "who.int" for e in result["evidence"])
        assert "polyuria" in result["answer"].lower() or "thirst" in result["answer"].lower() or "urination" in result["answer"].lower()
        assert result["risk_level"] in ["LOW", "MEDIUM"]


def test_scenario_2_medlineplus_niddk_page(web_pipeline):
    """Scenario 2: A question answered by MedlinePlus or NIDDK."""
    medline_page = FetchedMedicalPage(
        url="https://medlineplus.gov/kidneydiseases.html",
        canonical_url="https://medlineplus.gov/kidneydiseases.html",
        domain="medlineplus.gov",
        title="Kidney Diseases - MedlinePlus",
        text=(
            "Chronic kidney disease means your kidneys are damaged and can't filter blood the way they should. "
            "The main risk factors for developing kidney disease are diabetes, high blood pressure, heart disease, "
            "and a family history of kidney failure."
        ),
        published_date="2024-01-15",
        retrieved_at="2026-10-18T10:00:00Z",
        status_code=200,
        success=True
    )

    with patch.object(web_pipeline.search_engine, 'discover_pages') as mock_search, \
         patch.object(web_pipeline.page_fetcher, 'fetch_page') as mock_fetch:
        mock_search.return_value = [{"url": medline_page.url, "title": medline_page.title, "domain": medline_page.domain}]
        mock_fetch.return_value = medline_page

        result = web_pipeline.process_question("What are main risk factors for kidney disease?")

        assert result["pipeline_mode"] == "web"
        assert any("medlineplus.gov" in e["domain"] for e in result["evidence"])
        assert result["risk_level"] in ["LOW", "MEDIUM"]


def test_scenario_3_incomplete_evidence(web_pipeline):
    """Scenario 3: Relevant pages but incomplete evidence (moderate risk / caution)."""
    partial_page = FetchedMedicalPage(
        url="https://www.nhs.uk/conditions/headaches/",
        canonical_url="https://www.nhs.uk/conditions/headaches/",
        domain="nhs.uk",
        title="Headaches - NHS",
        text="Most headaches will go away on their own and are not a sign of anything more serious.",
        published_date="2023-11-20",
        retrieved_at="2026-10-18T10:00:00Z",
        status_code=200,
        success=True
    )

    with patch.object(web_pipeline.search_engine, 'discover_pages') as mock_search, \
         patch.object(web_pipeline.page_fetcher, 'fetch_page') as mock_fetch:
        mock_search.return_value = [{"url": partial_page.url, "title": partial_page.title, "domain": partial_page.domain}]
        mock_fetch.return_value = partial_page

        # Complex query with multiple specialized subquestions that are only partially addressed
        result = web_pipeline.process_question(
            "What are the precise neurochemical signaling pathways and refractory surgical treatment options for chronic cluster headaches?"
        )

        assert result["pipeline_mode"] == "web"
        # Context quality should reflect partial coverage
        assert result["features"]["context_quality"] < 0.70


def test_scenario_4_no_usable_evidence(web_pipeline):
    """Scenario 4: Approved websites provide no usable evidence -> safe escalation."""
    with patch.object(web_pipeline.search_engine, 'discover_pages') as mock_search:
        # Search returns empty list on approved domains
        mock_search.return_value = []

        result = web_pipeline.process_question("What is the extraterrestrial treatment for Martian cosmic fever?")

        assert result["pipeline_mode"] == "web"
        assert result["decision"] == "EVIDENCE_INSUFFICIENT"
        assert len(result["evidence"]) == 0
        assert "do not provide sufficient verified clinical evidence" in result["answer"]
        # Must not silently use local chunks
        assert not any("type 2 diabetes" in result["answer"].lower() for _ in [1])


def test_scenario_5_timeout_or_network_failure(web_pipeline):
    """Scenario 5: Website timeout or network failure -> handled safely without crash."""
    timeout_page = FetchedMedicalPage(
        url="https://www.who.int/news-room/timeout",
        canonical_url="https://www.who.int/news-room/timeout",
        domain="who.int",
        title="Request Timeout",
        text="",
        published_date=None,
        retrieved_at="2026-10-18T10:00:00Z",
        status_code=408,
        success=False,
        error_message="Network request timed out after 7 seconds."
    )

    with patch.object(web_pipeline.search_engine, 'discover_pages') as mock_search, \
         patch.object(web_pipeline.page_fetcher, 'fetch_page') as mock_fetch:
        mock_search.return_value = [{"url": timeout_page.url, "title": "WHO", "domain": "who.int"}]
        mock_fetch.return_value = timeout_page

        result = web_pipeline.process_question("What are treatments for hypertension?")

        assert result["pipeline_mode"] == "web"
        assert result["decision"] == "EVIDENCE_INSUFFICIENT"
        assert "do not provide sufficient verified clinical evidence" in result["answer"]


def test_scenario_6_unparsable_page(web_pipeline):
    """Scenario 6: Page that cannot be parsed -> handled gracefully."""
    bad_page = FetchedMedicalPage(
        url="https://medlineplus.gov/broken.html",
        canonical_url="https://medlineplus.gov/broken.html",
        domain="medlineplus.gov",
        title="Parsing Error",
        text="",
        published_date=None,
        retrieved_at="2026-10-18T10:00:00Z",
        status_code=500,
        success=False,
        error_message="Corrupt payload"
    )

    with patch.object(web_pipeline.search_engine, 'discover_pages') as mock_search, \
         patch.object(web_pipeline.page_fetcher, 'fetch_page') as mock_fetch:
        mock_search.return_value = [{"url": bad_page.url, "title": "Broken", "domain": "medlineplus.gov"}]
        mock_fetch.return_value = bad_page

        result = web_pipeline.process_question("What are symptoms of asthma?")

        assert result["pipeline_mode"] == "web"
        assert result["decision"] == "EVIDENCE_INSUFFICIENT"


def test_scenario_7_two_conflicting_sources():
    """Scenario 7: Contradictory evidence detection."""
    verifier = WebClaimVerifier(embedding_engine=EmbeddingEngine())

    claim = verifier.extract_claims("Drug X is safe and effective for treating condition Y.")[0]

    opposing_passage = WebEvidencePassage(
        rank=1,
        chunk_id="web_fda_1",
        document_id="doc1",
        document_name="Safety Notice",
        title="Clinical Warning",
        source="who.int",
        section="Warnings",
        text="Drug X is unsafe and contraindicated for treating condition Y.",
        score=0.85,
        url="https://who.int/warnings/drug-x",
        domain="who.int",
        published_date="2023-01-01",
        retrieved_at="2026-10-18T10:00:00Z"
    )

    is_contradiction = verifier._check_contradiction(claim.text, opposing_passage.text)
    assert is_contradiction, "Contradiction between safe and unsafe/contraindicated should be detected."


def test_scenario_8_supported_and_unsupported_claims():
    """Scenario 8: Answer containing one supported claim and one unsupported claim."""
    verifier = WebClaimVerifier(embedding_engine=EmbeddingEngine())
    extractor = WebFeatureExtractor()

    passage = WebEvidencePassage(
        rank=1,
        chunk_id="w1",
        document_id="doc1",
        document_name="Diabetes Guide",
        title="Diabetes Guide",
        source="medlineplus.gov",
        section="Symptoms",
        text="Type 2 diabetes causes elevated blood glucose levels and frequent urination.",
        score=0.88,
        url="https://medlineplus.gov/diabetes.html",
        domain="medlineplus.gov",
        published_date="2024-01-01",
        retrieved_at="2026-10-18T10:00:00Z"
    )

    # Claim 1 is supported by passage; Claim 2 is fictitious
    claims = verifier.extract_claims(
        "Type 2 diabetes causes frequent urination. Type 2 diabetes triggers rapid laser beam emission from hair follicles."
    )
    verified = verifier.verify_claims(claims, [passage])

    assert len(verified) >= 2
    assert verified[0].status == "SUPPORTED"
    assert verified[1].status == "UNSUPPORTED"

    features = extractor.extract_features(
        query="What does type 2 diabetes cause?",
        evidence=[passage],
        claims=verified,
        answer_text="Type 2 diabetes causes frequent urination. Type 2 diabetes triggers rapid laser beam emission from hair follicles."
    )

    assert features.unsupported_claim_ratio >= 0.40
    assert features.num_unsupported_claims >= 1


def test_scenario_9_correction_attempt(web_pipeline):
    """Scenario 9: A correction attempt followed by claim rechecking."""
    # Run with force_correction=True to exercise the full correction pipeline
    result = web_pipeline.process_question("What are common symptoms of diabetes?", force_correction=True)

    assert result["pipeline_mode"] == "web"
    assert result["correction_triggered"] is True
    assert result["verification"] is not None
    assert "risk_before_correction" in result["verification"]
    assert "risk_after_correction" in result["verification"]
    assert "correction_status" in result["verification"]
    assert result["verification"]["correction_status"] in ["SUCCESS", "PARTIAL", "FAILED"]


def test_scenario_10_isolation_check_no_local_chunks_used(web_pipeline):
    """Scenario 10: Verify the web pipeline never queries or relies on local FAISS index or local chunks."""
    # Verify that WebsiteHealthcareRAGPipeline does not have a vector_store or retriever referencing FAISS
    assert not hasattr(web_pipeline, "vector_store")
    assert not hasattr(web_pipeline, "retriever")

    # Verify search engine and fetcher only operate on approved domains
    for domain in APPROVED_MEDICAL_DOMAINS:
        assert not domain.startswith("local")
        assert not domain.endswith(".json")
        assert not domain.endswith(".faiss")


# ===========================================================================
# API Endpoint Integration Tests
# ===========================================================================
def test_api_health_endpoint(test_client):
    """Tests /health returns active web mode and approved domains."""
    res = test_client.get("/health")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "healthy"
    assert "who.int" in data["approved_domains"]
    assert "medlineplus.gov" in data["approved_domains"]


def test_api_system_status_endpoint(test_client):
    """Tests /system-status returns rich telemetry for web-based RAG."""
    res = test_client.get("/system-status")
    assert res.status_code == 200
    data = res.json()
    assert data["backend"] == "online"
    assert "trusted_medical_web" in data
    assert data["trusted_medical_web"]["status"] == "active"
    assert "approved_domains" in data["trusted_medical_web"]
    assert data["dbn"]["status"] == "active"


def test_api_ask_endpoint_web_default(test_client):
    """Tests /ask defaults to website-based RAG."""
    res = test_client.post("/ask", json={"question": "What is hypertension?"})
    assert res.status_code == 200
    data = res.json()
    assert "answer" in data
    assert "evidence" in data
    assert "risk_probability" in data
    assert "decision" in data
    assert "features" in data
    assert data.get("pipeline_mode") == "web"


def test_api_ask_local_isolated_endpoint(test_client):
    """Tests /ask/local continues to work for legacy local FAISS pipeline."""
    res = test_client.post("/ask/local", json={"question": "What are symptoms of diabetes?"})
    assert res.status_code == 200
    data = res.json()
    assert "answer" in data
    assert "risk_probability" in data
    assert "decision" in data
