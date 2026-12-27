# Hallucination Detection and Adaptive Correction for Retrieval-Augmented Generation in Healthcare

### *An Evidence-Grounded AI System for Reliable Healthcare Question Answering*

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Python: 3.11+](https://img.shields.io/badge/Python-3.11%2B-cyan.svg)](backend)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115%2B-teal.svg)](backend)
[![Next.js: 15.1+](https://img.shields.io/badge/Next.js-15.1%2B-black.svg)](frontend)
[![React: 19](https://img.shields.io/badge/React-19-61DAFB.svg)](frontend)
[![FAISS](https://img.shields.io/badge/FAISS-CPU%201.8%2B-blueviolet.svg)](backend)
[![pgmpy](https://img.shields.io/badge/pgmpy-2--TBN%20Inference-orange.svg)](backend)

> **Medical Disclaimer**: This system is an academic research prototype intended for educational and scientific research purposes. It does not provide medical diagnosis, treatment, or personalized medical advice. Healthcare information should always be verified with qualified healthcare professionals and authoritative sources.

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Key Features](#2-key-features)
3. [System Architecture](#3-system-architecture)
4. [Approved Medical Sources (`web_rag`)](#4-approved-medical-sources-web_rag)
5. [Dynamic Bayesian Network (2-TBN) Risk Model](#5-dynamic-bayesian-network-2-tbn-risk-model)
6. [Frontend Interfaces & Routes](#6-frontend-interfaces--routes)
7. [REST API Reference](#7-rest-api-reference)
8. [Configuration & Environment Variables](#8-configuration--environment-variables)
9. [Quick Start Guide](#9-quick-start-guide)
10. [Verification, Testing & Benchmark Evaluation](#10-verification-testing--benchmark-evaluation)
11. [Extending the Local Knowledge Base](#11-extending-the-local-knowledge-base)
12. [Directory Structure](#12-directory-structure)
13. [Documentation Index](#13-documentation-index)
14. [Scientific Integrity, Limitations & License](#14-scientific-integrity-limitations--license)

---

## 1. Project Overview

Large Language Models (LLMs) used for clinical question answering can generate plausible-sounding but factually unsupported or incorrect statements (**hallucinations**). Standard Retrieval-Augmented Generation (RAG) mitigates this by retrieving external context, but still fails when retrieved passages are incomplete, noisy, low-relevance, or contradicted by the generated answer.

This repository implements an **evidence-grounded healthcare QA system** that detects potential hallucinations probabilistically and attempts closed-loop adaptive correction before returning a final response. It combines:

- **Two strictly isolated RAG pipelines**:
  1. **Trusted Medical Website-Based RAG (`web_rag` — default active mode)**: Searches and fetches live evidence strictly over HTTPS from 6 allowlisted authoritative medical organizations and biomedical databases, processes passages strictly in memory, verifies claims against retrieved web text, estimates risk with a redesigned 2-Time-Slice Dynamic Bayesian Network (2-TBN), and performs targeted web re-retrieval when risk is high. Does **not** read or fall back to local guideline chunks or the local FAISS index.
  2. **Legacy Curated Guideline RAG (`rag` — isolated offline mode)**: Indexes **30 curated semantic chunks** from 5 authoritative clinical guideline documents (ADA, ACC/AHA, GINA, WHO, and anemia prevention guidance) into a local FAISS `IndexFlatIP` vector store using `sentence-transformers/all-MiniLM-L6-v2` embeddings.
- **Claim-Level Verification & Quantitative Consistency Analysis**: Breaks generated answers into atomic testable claims and scores support, contradiction, coverage, and unsupported claim ratios.
- **Probabilistic Risk Modeling (2-TBN DBN)**: Estimates the posterior probability distribution over hallucination risk states (`LOW`, `MEDIUM`, `HIGH`).
- **Closed-Loop Adaptive Correction**: Reformulates targeted queries around unsupported gaps, retrieves supplemental evidence, regenerates a constrained answer, and re-runs DBN inference at time slice `t = 1`.
- **Two Next.js 15 Frontend Dashboards** with optional browser-based voice input/output (Web Speech API).
- **Offline Grounded Fallback**: Automatically runs a built-in grounded extractive engine when no external LLM API key (`GEMINI_API_KEY`, `OPENAI_API_KEY`, or `GROQ_API_KEY`) is configured.

---

## 2. Key Features

- **Strict Domain Allowlisting & Safe Fetching**: HTTPS-only enforcement, redirect validation, domain allowlist verification, and in-memory TTL caching (`WEB_CACHE_TTL`, default `3600s`).
- **Zero Synthetic Sources**: Discovers real URLs from MedlinePlus API, PubMed E-Utilities API, WHO, NHS, NIDDK, and NIH — never fabricates URLs or citations.
- **Multi-Provider LLM Support**: Supports Google Gemini (`gemini-1.5-flash`), OpenAI (`gpt-4o-mini`), and Groq (`llama-3.3-70b-versatile`), with automatic fallback to an offline grounded extractive engine.
- **Full Step-by-Step Audit Trail**: Every response exposes retrieved evidence passages with source metadata/URLs, extracted atomic claims, verification features, DBN posterior probabilities, policy decision, and correction history.
- **Voice Assistant Support**: Client-side speech-to-text input and text-to-speech playback using the browser Web Speech API (`VoiceAssistant.tsx`).
- **Automated Test Suite**: 33 `pytest` tests covering chunking, embeddings/FAISS, claim consistency, DBN inference, FastAPI endpoints, and end-to-end `web_rag` safety and behavior.

---

## 3. System Architecture

### Traditional RAG vs. This System

```text
Traditional RAG:
  User Question ──► Retrieve Passages ──► Generate Answer ──► Output
  (No claim verification, no probabilistic risk modeling, no error recovery)
```

### Primary Pipeline: Trusted Medical Website-Based RAG (`web_rag`)

```text
User Question
      │
      ▼
Domain-Restricted Medical Discovery (WHO, MedlinePlus, NIH, NIDDK, NHS, PubMed)
      │
      ▼
Safe HTTPS Page Fetching (Allowlist & Redirect Validation + In-Memory TTL Cache)
      │
      ▼
In-Memory Passage Extraction & Cleaning
      │
      ▼
Dense Passage Ranking & Similarity Filtering (all-MiniLM-L6-v2)
      │
      ▼
Evidence-Grounded Answer Generation (with Clickable Source Citations)
      │
      ▼
Atomic Clinical Claim Decomposition & Semantic Entailment Verification
      │
      ▼
5 DBN Feature Observations (RQ, CQ, AC, UR, LC)
      │
      ▼
Dynamic Bayesian Network (2-TBN Forward Filtering, t = 0)
      │
      ▼
Posterior Hallucination Risk P(H_0) & Policy Decision
      ├── Low Risk    (P < 0.35)          ──► ACCEPT
      ├── Medium Risk (0.35 ≤ P < 0.65)   ──► ACCEPT WITH CAUTION
      └── High Risk   (P ≥ 0.65)          ──► ADAPTIVE WEB CORRECTION LOOP
                                                    │
                                                    ▼
                                              Targeted Query Reformulation
                                                    │
                                                    ▼
                                              Approved-Domain Re-Search & Deduplication
                                                    │
                                                    ▼
                                              Constrained Answer Re-Generation
                                                    │
                                                    ▼
                                              Claim Re-Verification & 2nd DBN Step (t = 1)
                                                    │
                                                    ▼
                                              Final Verified Answer + Full Audit Trace
```

*(If approved websites do not yield sufficient verified evidence, the pipeline returns an explicit safety refusal instead of speculating.)*

### Secondary Pipeline: Legacy Local Guideline RAG (`rag`)

Used when `RAG_PIPELINE_MODE=local` or when calling `/ask/local` (or running `/evaluation/run`). Queries the local FAISS index built from 5 clinical guideline documents (30 chunks) in `backend/knowledge_base/`, with thresholds `LOW < 0.40`, `MEDIUM 0.40–0.69`, `HIGH ≥ 0.70`.

### Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Backend API** | Python 3.11+, FastAPI, Uvicorn, Pydantic v2, `python-dotenv` |
| **Retrieval & NLP** | `sentence-transformers` (`all-MiniLM-L6-v2`, 384-d), `faiss-cpu`, `torch`, `scikit-learn`, `numpy`, `pandas` |
| **Web Retrieval** | `requests`, `beautifulsoup4`, `httpx`, MedlinePlus API, PubMed E-Utilities API |
| **Probabilistic Risk** | `pgmpy` + custom validated NumPy 2-TBN forward filtering |
| **Frontend UI** | Next.js 15.1+, React 19, TypeScript 5.7, Tailwind CSS 3.4, Recharts, Lucide & Heroicons |
| **Testing** | `pytest` (33 automated tests) |

---

## 4. Approved Medical Sources (`web_rag`)

Enforced strictly in [`backend/web_rag/sources.py`](backend/web_rag/sources.py):

| Domain | Organization | Category | Authority Weight |
| :--- | :--- | :--- | :---: |
| `who.int` | World Health Organization | Global Public Health Guidance | `0.95` |
| `medlineplus.gov` | MedlinePlus (NLM) | Patient-Facing Health Information | `0.95` |
| `niddk.nih.gov` | NIDDK (NIH) | Specialized Clinical Guidance | `0.95` |
| `nih.gov` | National Institutes of Health | Biomedical Research & Clinical Guidelines | `0.90` |
| `nhs.uk` | National Health Service (UK) | Clinical Practice & Patient Care | `0.90` |
| `pubmed.ncbi.nlm.nih.gov` | PubMed (NCBI / NLM) | Peer-Reviewed Literature & Abstracts | `0.80` |

> NLM/NCBI API endpoints (`wsearch.nlm.nih.gov`, `eutils.ncbi.nlm.nih.gov`, `ncbi.nlm.nih.gov`) are also permitted solely to serve MedlinePlus and PubMed search queries. Plain `http://` URLs and all non-allowlisted domains are rejected.

---

## 5. Dynamic Bayesian Network (2-TBN) Risk Model

The `web_rag` DBN ([`backend/web_rag/dbn_model.py`](backend/web_rag/dbn_model.py)) models latent hallucination risk $H_t \in \{\text{LOW}, \text{MEDIUM}, \text{HIGH}\}$ across retrieval/correction stages $t = 0, 1, \dots$:

- **Baseline Prior** $P(H_0)$: `[0.50, 0.35, 0.15]` (LOW, MEDIUM, HIGH)
- **Transition Matrix** $P(H_t \mid H_{t-1})$ (rows = previous state, columns = next state):
  - From `LOW`: `[0.80, 0.15, 0.05]`
  - From `MEDIUM`: `[0.30, 0.55, 0.15]`
  - From `HIGH`: `[0.15, 0.40, 0.45]`
- **Observation Features & Emission Strengths**:

| Feature | Code | Emission Strength | Direction |
| :--- | :---: | :---: | :--- |
| Answer–Evidence Consistency | `AC` | `0.85` | Higher value → lower risk |
| Unsupported Claim Ratio | `UR` | `0.80` | Higher value → higher risk (inverted) |
| Retrieval Quality | `RQ` | `0.70` | Higher value → lower risk |
| Context Quality | `CQ` | `0.65` | Higher value → lower risk |
| LLM Confidence | `LC` | `0.35` | Higher value → lower risk |

- **Discretization**:
  - Positive features (`AC`, `RQ`, `CQ`, `LC`): `< 0.40` (LOW), `0.40–0.70` (MEDIUM), `≥ 0.70` (HIGH)
  - Inverted feature (`UR`): `< 0.15` (LOW), `0.15–0.45` (MEDIUM), `≥ 0.45` (HIGH)
- **Policy Thresholds**:
  - `web_rag` defaults: `LOW < 0.35` | `MEDIUM 0.35–0.65` | `HIGH ≥ 0.65`
  - Legacy local `rag` defaults: `LOW < 0.40` | `MEDIUM 0.40–0.70` | `HIGH ≥ 0.70`

> **Provisional Parameters Notice**: All prior, transition, and conditional probability tables (CPTs) are explicitly labeled as provisional expert-designed prototype parameters. Every CPT row is mathematically validated to sum strictly to `1.0`. They are **not** claimed to be empirically calibrated on clinical trial datasets.

---

## 6. Frontend Interfaces & Routes

The Next.js 15 frontend (`frontend/`) provides **two user interfaces** sharing the same FastAPI backend:

### A. Research Dashboard (Default — `http://localhost:3000`)

| Route | Page | Description |
| :--- | :--- | :--- |
| `/` | **Home** | Problem statement, interactive pipeline visualization, and capability overview. |
| `/healthcare-qa-demo` | **Healthcare QA Demo** | Interactive QA workbench with evidence, claims, DBN chart, decision, and correction panels. |
| `/system-architecture` | **System Architecture** | Topological SVG pipeline flow and subsystem technical specifications. |
| `/dbn-risk` | **DBN Risk Methodology** | 2-Time-Slice graphical topology, transition matrix, and CPT disclosures. |
| `/adaptive-correction` | **Adaptive Correction** | Closed-loop remediation workflow and comparison against blind retry. |
| `/research` | **Research Methodology** | Formal research questions, motivation, and scope/limitations. |
| `/evaluation` | **Evaluation Benchmark** | Retrieval (Precision@K, Recall@K, MRR), faithfulness metrics, and live runner. |
| `/research-console` | **Research Console** | Live operational telemetry for backend, web sources, FAISS, embeddings, LLM, and DBN. |

### B. Separate New UI v2 (`http://localhost:3001/new-ui` via `start_new_ui.bat`)

| Route | Description |
| :--- | :--- |
| `/new-ui` | Unified v2 shell with tabbed navigation (`?tab=home\|qa\|architecture\|correction\|console`). |
| `/new-ui/healthcare-qa` | v2 Healthcare QA view with voice assistant controls. |
| `/new-ui/system-architecture` | v2 System Architecture & topology view. |
| `/new-ui/adaptive-correction` | v2 Adaptive Correction loop visualizer. |
| `/new-ui/console` | v2 Research Console telemetry view. |

---

## 7. REST API Reference

Interactive Swagger docs are available at `http://localhost:8000/docs` when the backend is running.

| Method | Endpoint | Description |
| :---: | :--- | :--- |
| `GET` | `/health` | Service health check, active pipeline mode, and approved domains list. |
| `GET` | `/system-status` | Telemetry for `web_rag`, cache, local knowledge base, FAISS, embeddings, LLM, and DBN. |
| `POST` | `/ask` | Full pipeline (defaults to `web`; pass `pipeline_mode: "local"` to switch). Supports `force_correction`. |
| `POST` | `/ask/web` | Explicitly executes the Trusted Medical Website-Based RAG pipeline. |
| `POST` | `/ask/local` | Explicitly executes the isolated legacy local FAISS RAG pipeline. |
| `POST` | `/retrieve` | Retrieves top-K evidence passages (`pipeline_mode`: `"web"` or `"local"`). |
| `POST` | `/generate` | Generates an evidence-grounded answer from caller-supplied context passages. |
| `POST` | `/detect` | Extracts atomic claims, computes consistency features, and runs DBN inference. |
| `POST` | `/correct` | Executes the adaptive correction loop on a candidate answer and evidence set. |
| `GET` | `/evaluation` | Returns current benchmark evaluation results (or `"not_evaluated"`). |
| `POST` | `/evaluation/run` | Runs the evaluation benchmark suite against the local clinical test set. |

Full request/response schemas are documented in [`docs/API_REFERENCE.md`](docs/API_REFERENCE.md).

---

## 8. Configuration & Environment Variables

### Backend (`backend/.env` — copy from [`backend/.env.example`](backend/.env.example))

| Variable | Default | Purpose |
| :--- | :--- | :--- |
| `RAG_PIPELINE_MODE` | `web` | Active default pipeline: `web` (trusted websites) or `local` (FAISS chunks). |
| `LLM_PROVIDER` | `gemini` | Active LLM provider: `gemini`, `openai`, or `groq`. |
| `GEMINI_API_KEY` | *(empty)* | Google Gemini API key (leave empty for offline extractive engine). |
| `GEMINI_MODEL` | `gemini-1.5-flash` | Gemini model identifier. |
| `OPENAI_API_KEY` | *(empty)* | Optional OpenAI API key. |
| `OPENAI_MODEL` | `gpt-4o-mini` | OpenAI model identifier. |
| `GROQ_API_KEY` | *(empty)* | Optional Groq API key. |
| `GROQ_MODEL` | `llama-3.3-70b-versatile` | Groq model identifier. |
| `EMBEDDING_MODEL` | `sentence-transformers/all-MiniLM-L6-v2` | Dense sentence embedding model (384 dimensions). |
| `GENERATION_TEMPERATURE` | `0.2` | Sampling temperature for external LLM generation. |
| `TOP_K` | `5` | Number of evidence passages retrieved. |
| `SIMILARITY_FLOOR` | `0.35` | Minimum similarity score threshold for passage filtering. |
| `WEB_LOW_RISK_THRESHOLD` | `0.35` | Web pipeline LOW/MEDIUM risk boundary. |
| `WEB_HIGH_RISK_THRESHOLD` | `0.65` | Web pipeline HIGH risk boundary (triggers adaptive correction). |
| `WEB_SEARCH_TIMEOUT` | `6` | Timeout (seconds) for medical web search calls. |
| `WEB_PAGE_FETCH_TIMEOUT` | `7` | Timeout (seconds) for HTTPS page fetches. |
| `WEB_CACHE_TTL` | `3600` | In-memory cache TTL (seconds) for web evidence. |
| `LOW_RISK_THRESHOLD` | `0.40` | Legacy local pipeline LOW/MEDIUM risk boundary. |
| `HIGH_RISK_THRESHOLD` | `0.70` | Legacy local pipeline HIGH risk boundary. |
| `MAX_CORRECTION_ITERATIONS` | `2` | Maximum adaptive correction iterations. |

### Frontend (`frontend/.env.local` — copy from [`frontend/.env.local.example`](frontend/.env.local.example))

| Variable | Default | Purpose |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_API_URL` | `http://localhost:8000` | Base URL for the FastAPI backend. |

---

## 9. Quick Start Guide

### Prerequisites

- **Python 3.11+**
- **Node.js 18+ & npm**
- Internet access for `web_rag` live medical source queries and initial Hugging Face embedding model download (no API key is required to run with the built-in grounded extractive engine).

### Option A: One-Click Windows Launchers

| Script | Action |
| :--- | :--- |
| `start_all.bat` | Launches both backend (`http://localhost:8000`) and frontend (`http://localhost:3000`). |
| `start_backend.bat` | Creates/activates `backend/.venv`, installs dependencies, copies `.env`, and starts FastAPI. |
| `start_frontend.bat` | Installs `node_modules`, copies `.env.local`, and starts Next.js dev server on port `3000`. |
| `start_new_ui.bat` | Builds (if needed) and serves the New UI v2 at `http://localhost:3001/new-ui`. |

### Option B: Manual Setup (Windows / macOS / Linux)

**1. Backend**

```bash
cd backend
python -m venv .venv

# Windows:
.venv\Scripts\activate
# macOS / Linux:
source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env      # On Windows cmd: copy .env.example .env
uvicorn app:app --reload --port 8000
```

**2. Frontend**

```bash
cd frontend
npm install
cp .env.local.example .env.local   # On Windows cmd: copy .env.local.example .env.local
npm run dev
```

Open `http://localhost:3000` (or `http://localhost:8000/docs` for the API explorer).

---

## 10. Verification, Testing & Benchmark Evaluation

### Automated Test Suite (33 Tests)

```bash
cd backend
python -m pytest tests
```

| Test File | Tests | Scope |
| :--- | :---: | :--- |
| `test_web_rag.py` | 19 | Domain allowlisting, HTTPS safety, caching, passage extraction/ranking, entailment, Web DBN, correction, end-to-end `web_rag` pipeline |
| `test_api.py` | 4 | FastAPI health, status, and REST endpoint contracts |
| `test_chunker.py` | 3 | Clinical document segmentation and chunk metadata |
| `test_dbn.py` | 3 | Legacy 2-TBN CPT normalization and filtering |
| `test_claims_consistency.py` | 2 | Atomic claim extraction and consistency scoring |
| `test_embeddings_faiss.py` | 2 | Dense embeddings and FAISS retrieval |

### Recorded Local Benchmark Snapshot

From [`backend/data/evaluation/evaluation_results.json`](backend/data/evaluation/evaluation_results.json) (evaluated on the 8-question clinical benchmark in [`healthcare_qa_benchmark.json`](backend/data/evaluation/healthcare_qa_benchmark.json) covering diabetes, hypertension, asthma, iron deficiency anemia, and heart failure):

| Metric | Recorded Value |
| :--- | :---: |
| Sample Size | `8` |
| Precision@3 | `0.9583` |
| Recall@3 | `1.0000` |
| Mean Reciprocal Rank (MRR) | `1.0000` |
| Faithfulness (Baseline / Adaptive) | `0.4538` / `0.4538` |
| Adaptive Corrections Triggered | `2` |
| Verification Success Rate | `0.0000` |
| Mean Risk (Before → After) | `0.9688` → `0.9991` |

*These values are reported exactly as produced by the current prototype evaluator and are not overstated. In particular, the local benchmark highlights that improving generation faithfulness and empirical DBN calibration remain active research areas.*

---

## 11. Extending the Local Knowledge Base

For isolated offline (`local` mode) experiments, you can add new clinical guideline documents:

1. Place clean `.txt` files with markdown-style section headings (`## 1. Title`) into `backend/knowledge_base/documents/`.
2. Rebuild the processed chunks and FAISS index from `backend/`:
   ```bash
   python -m rag.document_loader
   ```
3. See [`backend/knowledge_base/README.md`](backend/knowledge_base/README.md) for provenance details.

Current documents in `backend/knowledge_base/documents/`:
- `diabetes_clinical_guidelines.txt`
- `hypertension_guidelines.txt`
- `asthma_management_guidelines.txt`
- `anemia_guidelines.txt`
- `cardiovascular_prevention.txt`

---

## 12. Directory Structure

```text
healthcare-rag-hallucination-detection/
├── backend/
│   ├── api/                         # FastAPI routes & request/response schemas
│   │   └── routes.py
│   ├── web_rag/                     # Primary Trusted Medical Website RAG pipeline
│   │   ├── cache.py                 # In-memory TTL cache
│   │   ├── claim_verifier.py        # Atomic claim decomposition & entailment
│   │   ├── correction.py            # Closed-loop adaptive web correction
│   │   ├── dbn_inference.py         # 2-TBN forward filtering engine
│   │   ├── dbn_model.py             # Web DBN priors, transitions & validated CPTs
│   │   ├── features.py              # RQ, CQ, AC, UR, LC feature extraction
│   │   ├── fetcher.py               # Safe HTTPS page fetcher & redirect validator
│   │   ├── passages.py              # In-memory HTML cleaning & passage chunking
│   │   ├── pipeline.py              # End-to-end web RAG orchestrator
│   │   ├── ranker.py                # Dense passage ranker & similarity filter
│   │   ├── search.py                # MedlinePlus, PubMed, WHO, NHS, NIH/NIDDK search
│   │   └── sources.py               # Strict domain allowlist & authority profiles
│   ├── rag/                         # Isolated Legacy Local Guideline RAG pipeline
│   │   ├── chunker.py
│   │   ├── document_loader.py
│   │   ├── embeddings.py
│   │   ├── generator.py             # Multi-provider LLM + offline extractive engine
│   │   ├── pipeline.py
│   │   ├── retriever.py
│   │   └── vector_store.py
│   ├── hallucination/               # Local claim extraction & consistency features
│   ├── dbn/                         # Local 2-TBN DBN model & inference
│   ├── correction/                  # Local query reformulation & re-verification
│   ├── evaluation/                  # Precision@K, Recall@K, MRR & faithfulness suite
│   ├── knowledge_base/              # 5 curated guideline docs, 30 chunks & FAISS index
│   ├── data/evaluation/             # Benchmark JSON & evaluation results snapshot
│   ├── tests/                       # 33 automated pytest unit & integration tests
│   ├── utils/                       # Logging configuration
│   ├── app.py                       # FastAPI entrypoint & lifespan setup
│   ├── config.py                    # Central configuration & thresholds
│   ├── requirements.txt             # Python dependencies
│   └── .env.example                 # Backend environment template
├── frontend/
│   ├── src/
│   │   ├── app/                     # Research Dashboard (8 routes) + New UI v2 (5 routes)
│   │   ├── components/              # Shared layout, SVG graphs, v2 views & VoiceAssistant
│   │   ├── lib/api.ts               # Typed API client
│   │   └── styles/                  # Tailwind & UI styles
│   ├── package.json
│   ├── next.config.mjs
│   ├── tailwind.config.js
│   ├── tsconfig.json
│   └── .env.local.example
├── docs/                            # Detailed technical & methodology documentation
├── start_all.bat                    # Windows dual launcher (backend + frontend)
├── start_backend.bat                # Windows backend launcher
├── start_frontend.bat               # Windows frontend launcher (port 3000)
├── start_new_ui.bat                 # Windows New UI v2 launcher (port 3001)
├── .env.example                     # Root backend environment template
├── .env.local.example               # Root frontend environment template
├── .gitignore
├── LICENSE                          # MIT License
└── README.md
```

---

## 13. Documentation Index

| Document | Topic |
| :--- | :--- |
| [`docs/SYSTEM_OVERVIEW.md`](docs/SYSTEM_OVERVIEW.md) | High-level architecture and design rationale |
| [`docs/INSTALLATION.md`](docs/INSTALLATION.md) | Step-by-step installation instructions |
| [`docs/RAG_PIPELINE.md`](docs/RAG_PIPELINE.md) | Document processing, embeddings, and retrieval flow |
| [`docs/HALLUCINATION_DETECTION.md`](docs/HALLUCINATION_DETECTION.md) | Claim decomposition and consistency feature engineering |
| [`docs/DBN_METHODOLOGY.md`](docs/DBN_METHODOLOGY.md) | Mathematical formulation of the 2-Time-Slice DBN |
| [`docs/ADAPTIVE_CORRECTION.md`](docs/ADAPTIVE_CORRECTION.md) | Closed-loop query reformulation and re-verification |
| [`docs/API_REFERENCE.md`](docs/API_REFERENCE.md) | Detailed REST endpoint documentation |
| [`docs/EVALUATION.md`](docs/EVALUATION.md) | Benchmark design and metric definitions |
| [`docs/LIMITATIONS.md`](docs/LIMITATIONS.md) | Known prototype limitations and safety boundaries |
| [`docs/TROUBLESHOOTING.md`](docs/TROUBLESHOOTING.md) | Common setup and runtime issues |
| [`backend/knowledge_base/README.md`](backend/knowledge_base/README.md) | Curated guideline provenance and ingestion guide |

---

## 14. Scientific Integrity, Limitations & License

- **Academic Research Prototype**: Intended strictly for education and research in reliable healthcare AI — not for clinical decision-making or patient care.
- **Transparent Metrics**: Un-evaluated components report `"not_evaluated"`, and recorded benchmark outputs are presented verbatim without cherry-picking or fabrication.
- **Uncalibrated Prototype CPTs**: DBN probabilities are expert-initialized priors ready for parameter learning on annotated medical hallucination datasets.
- **Web Source Availability**: Live `web_rag` queries depend on external medical websites/APIs being reachable and may be affected by network timeouts or HTML layout changes.
- **License**: Released under the [MIT License](LICENSE).
