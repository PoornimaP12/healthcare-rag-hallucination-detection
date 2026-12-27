"""Integration tests for FastAPI application and endpoints."""

import pytest
from fastapi.testclient import TestClient
from app import app
from api.routes import set_pipeline
from rag.pipeline import HealthcareRAGPipeline

client = TestClient(app)


@pytest.fixture(scope="module", autouse=True)
def init_pipeline():
    # Warm up pipeline for test client
    pipe = HealthcareRAGPipeline()
    set_pipeline(pipe)
    return pipe


def test_health_endpoint():
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json()["status"] == "healthy"


def test_system_status_endpoint():
    res = client.get("/system-status")
    assert res.status_code == 200
    data = res.json()
    assert data["backend"] == "online"
    assert data["faiss"]["total_vectors"] > 0
    assert data["knowledge_base"]["document_count"] >= 4


def test_retrieve_endpoint():
    res = client.post("/retrieve", json={"question": "What are common symptoms of diabetes?", "top_k": 3})
    assert res.status_code == 200
    data = res.json()
    assert len(data["evidence"]) > 0
    assert "score" in data["evidence"][0]
    assert data["evidence"][0]["score"] > 0.40


def test_ask_endpoint():
    res = client.post("/ask", json={"question": "What are common symptoms of diabetes?"})
    assert res.status_code == 200
    data = res.json()
    assert "answer" in data
    assert "risk_probability" in data
    assert "decision" in data
    assert len(data["pipeline_status"]) >= 6
    assert data["risk_level"] in ["LOW", "MEDIUM", "HIGH"]
