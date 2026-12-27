# REST API Reference

The FastAPI backend exposes typed JSON REST endpoints on port 8000. Interactive Swagger UI is accessible at `http://localhost:8000/docs`.

---

### Endpoints Overview

| Method | Route | Description |
| :--- | :--- | :--- |
| `GET` | `/health` | Service liveness probe. |
| `GET` | `/system-status` | Full telemetry of backend, FAISS, embeddings, LLM, and DBN. |
| `POST` | `/ask` | Full end-to-end RAG pipeline with DBN risk and adaptive correction. |
| `POST` | `/retrieve` | Vector search retrieving top-K guideline chunks from FAISS. |
| `POST` | `/generate` | Grounded clinical answer synthesis from provided context. |
| `POST` | `/detect` | Atomic claim extraction and hallucination feature calculation. |
| `POST` | `/correct` | Executes closed-loop query reformulation and re-verification. |
| `GET` | `/evaluation` | Retrieves benchmark metrics or `not_evaluated` status. |
| `POST` | `/evaluation/run` | Triggers empirical evaluation run across benchmark test set. |

---

### Detailed Endpoint Specifications

#### 1. `POST /ask`
Executes complete clinical inference flow.

**Request Body:**
```json
{
  "question": "What are common symptoms of diabetes?",
  "force_correction": false
}
```

**Response Body:**
```json
{
  "question": "What are common symptoms of diabetes?",
  "answer": "According to clinical guidelines, common symptoms of diabetes include polyuria (frequent urination), polydipsia (excessive thirst), fatigue, and unexplained weight loss...",
  "evidence": [
    {
      "rank": 1,
      "chunk_id": "diabetes_guidelines_c0",
      "document_id": "diabetes_clinical_guidelines",
      "document_name": "ADA Clinical Practice Recommendations 2024",
      "title": "ADA Standards of Care: Diabetes Diagnosis",
      "source": "American Diabetes Association (ADA)",
      "section": "Diagnostic Criteria",
      "text": "Polyuria, polydipsia, and unexplained weight loss are cardinal symptoms...",
      "score": 0.842
    }
  ],
  "claims": [
    {
      "claim_id": "claim_0",
      "text": "Diabetes causes polyuria and polydipsia.",
      "status": "SUPPORTED",
      "support_score": 0.88,
      "matched_chunk_id": "diabetes_guidelines_c0",
      "matched_source": "American Diabetes Association (ADA)"
    }
  ],
  "features": {
    "retrieval_quality": 0.824,
    "context_quality": 0.760,
    "answer_evidence_consistency": 0.880,
    "unsupported_claim_ratio": 0.000,
    "llm_confidence": 0.900,
    "num_claims": 3,
    "num_supported_claims": 3,
    "num_weak_claims": 0,
    "num_unsupported_claims": 0
  },
  "risk_probability": 0.165,
  "risk_level": "LOW",
  "decision": "ACCEPT",
  "correction_triggered": false,
  "original_answer": null,
  "corrected_answer": null,
  "risk_before_correction": null,
  "risk_after_correction": null,
  "verification": null,
  "dbn": {
    "time_step": 0,
    "posterior_distribution": {
      "LOW": 0.825,
      "MEDIUM": 0.142,
      "HIGH": 0.033
    },
    "risk_probability": 0.165,
    "risk_percentage": 16.5,
    "risk_level": "LOW",
    "decision": "ACCEPT",
    "evidence_states": {
      "retrieval_quality": "HIGH",
      "context_quality": "HIGH",
      "answer_evidence_consistency": "HIGH",
      "unsupported_claim_ratio": "LOW",
      "llm_confidence": "HIGH"
    }
  },
  "pipeline_status": [
    { "step": 1, "name": "Query Received", "status": "completed", "detail": "Sanitized clinical query" },
    { "step": 2, "name": "Retrieving Evidence", "status": "completed", "detail": "Retrieved 5 FAISS chunks" },
    { "step": 3, "name": "Generating Answer", "status": "completed", "detail": "Context-grounded synthesis" },
    { "step": 4, "name": "Checking Consistency", "status": "completed", "detail": "3 claims parsed" },
    { "step": 5, "name": "Estimating Risk", "status": "completed", "detail": "DBN Risk: 16.5% (LOW)" },
    { "step": 6, "name": "Making Decision", "status": "completed", "detail": "Decision: ACCEPT" },
    { "step": 7, "name": "Adaptive Correction", "status": "skipped", "detail": "Not required" },
    { "step": 8, "name": "Re-Verification", "status": "skipped", "detail": "Not required" },
    { "step": 9, "name": "Final Answer", "status": "completed", "detail": "Grounded answer certified" }
  ]
}
```

---

#### 2. `POST /retrieve`
```json
{
  "question": "What are cardinal symptoms of heart failure?",
  "top_k": 3
}
```

#### 3. `GET /system-status`
Returns status of backend, FAISS index vector count, knowledge base document count, loaded embedding model, active LLM provider, and DBN thresholds.
