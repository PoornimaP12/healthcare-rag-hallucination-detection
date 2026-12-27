"""Unit tests for claim decomposition and consistency verification."""

import pytest
from hallucination.claim_extractor import ClaimExtractor
from hallucination.consistency import ConsistencyAnalyzer
from hallucination.features import FeatureExtractor
from rag.embeddings import EmbeddingEngine
from rag.retriever import RetrievedEvidence


def test_claim_extraction():
    extractor = ClaimExtractor()
    sample_answer = (
        "Diabetes mellitus causes polyuria and persistent thirst. "
        "Furthermore, patients can experience extreme fatigue."
    )
    claims = extractor.extract_claims(sample_answer)
    assert len(claims) >= 2
    assert any("polyuria" in c.text.lower() for c in claims)


def test_consistency_and_feature_extraction():
    engine = EmbeddingEngine()
    extractor = ClaimExtractor()
    analyzer = ConsistencyAnalyzer(engine)
    feat_calc = FeatureExtractor()

    evidence = [
        RetrievedEvidence(
            rank=1,
            chunk_id="chunk_1",
            document_id="doc_diabetes",
            document_name="diabetes.txt",
            title="Diabetes Guidelines",
            source="ADA",
            section="Symptoms",
            text="Common clinical manifestations include polyuria, polydipsia (excessive thirst), and fatigue.",
            score=0.82
        )
    ]

    answer = "Diabetes leads to excessive urination (polyuria) and extreme thirst."
    claims = extractor.extract_claims(answer)
    verified_claims = analyzer.verify_claims(claims, evidence)

    assert len(verified_claims) >= 1
    assert verified_claims[0].status == "SUPPORTED"
    assert verified_claims[0].support_score > 0.60

    features = feat_calc.extract_features(
        query="What are symptoms of diabetes?",
        evidence=evidence,
        claims=verified_claims,
        answer_text=answer
    )

    assert features.retrieval_quality > 0.50
    assert features.answer_evidence_consistency > 0.50
    assert features.unsupported_claim_ratio == 0.0
