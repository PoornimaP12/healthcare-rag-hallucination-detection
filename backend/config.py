"""Central configuration for Healthcare RAG Hallucination Detection & Adaptive Correction System.

Manages all file paths, model configurations, retrieval hyperparameters,
Dynamic Bayesian Network (DBN) states, and risk thresholds.
"""

from __future__ import annotations

import os
from pathlib import Path
from dotenv import load_dotenv

# Base backend directory
BACKEND_DIR = Path(__file__).resolve().parent

# Load .env if present
ENV_FILE = BACKEND_DIR / ".env"
if ENV_FILE.exists():
    load_dotenv(dotenv_path=ENV_FILE, override=True)
else:
    # Also look at root directory
    ROOT_ENV = BACKEND_DIR.parent / ".env"
    if ROOT_ENV.exists():
        load_dotenv(dotenv_path=ROOT_ENV, override=True)

# ---------------------------------------------------------------------------
# Directory Paths
# ---------------------------------------------------------------------------
KNOWLEDGE_BASE_DIR = BACKEND_DIR / "knowledge_base"
DOCUMENTS_DIR = KNOWLEDGE_BASE_DIR / "documents"
PROCESSED_DIR = KNOWLEDGE_BASE_DIR / "processed"
INDEX_DIR = KNOWLEDGE_BASE_DIR / "index"
FAISS_INDEX_FILE = INDEX_DIR / "index.faiss"
METADATA_FILE = INDEX_DIR / "metadata.pkl"
CHUNKS_FILE = PROCESSED_DIR / "chunks.json"

EVAL_DATA_DIR = BACKEND_DIR / "data" / "evaluation"
BENCHMARK_FILE = EVAL_DATA_DIR / "healthcare_qa_benchmark.json"

# Ensure runtime directories exist
DOCUMENTS_DIR.mkdir(parents=True, exist_ok=True)
PROCESSED_DIR.mkdir(parents=True, exist_ok=True)
INDEX_DIR.mkdir(parents=True, exist_ok=True)
EVAL_DATA_DIR.mkdir(parents=True, exist_ok=True)

# ---------------------------------------------------------------------------
# Embedding Configuration
# ---------------------------------------------------------------------------
# Default: lightweight, high-performance sentence-transformers model
EMBEDDING_MODEL_NAME = os.getenv("EMBEDDING_MODEL", "sentence-transformers/all-MiniLM-L6-v2")
EMBEDDING_DIM = 384

# ---------------------------------------------------------------------------
# Retrieval Configuration
# ---------------------------------------------------------------------------
TOP_K = int(os.getenv("TOP_K", "5"))
SIMILARITY_FLOOR = float(os.getenv("SIMILARITY_FLOOR", "0.35"))

# ---------------------------------------------------------------------------
# LLM Provider Configuration
# ---------------------------------------------------------------------------
LLM_PROVIDER = os.getenv("LLM_PROVIDER", "gemini").lower()
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-1.5-flash")

OPENAI_API_KEY = os.getenv("OPENAI_API_KEY", "").strip()
OPENAI_MODEL = os.getenv("OPENAI_MODEL", "gpt-4o-mini")

GROQ_API_KEY = os.getenv("GROQ_API_KEY", "").strip()
GROQ_MODEL = os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile")

GENERATION_TEMPERATURE = float(os.getenv("GENERATION_TEMPERATURE", "0.2"))

# ---------------------------------------------------------------------------
# DBN & Risk Threshold Configuration (Default prototype thresholds)
# ---------------------------------------------------------------------------
# LOW: risk < 0.40 -> Accept
# MEDIUM: 0.40 <= risk < 0.70 -> Accept with caution / alert
# HIGH: risk >= 0.70 -> Trigger adaptive correction
LOW_RISK_THRESHOLD = float(os.getenv("LOW_RISK_THRESHOLD", "0.40"))
HIGH_RISK_THRESHOLD = float(os.getenv("HIGH_RISK_THRESHOLD", "0.70"))

DBN_STATES = ["LOW", "MEDIUM", "HIGH"]
MAX_CORRECTION_ITERATIONS = int(os.getenv("MAX_CORRECTION_ITERATIONS", "2"))

# ---------------------------------------------------------------------------
# Pipeline Selection & Web-RAG Configuration
# ---------------------------------------------------------------------------
# Pipeline Mode: 'web' (trusted medical websites) or 'local' (legacy local chunks)
RAG_PIPELINE_MODE = os.getenv("RAG_PIPELINE_MODE", "web").lower()

WEB_SEARCH_TIMEOUT = int(os.getenv("WEB_SEARCH_TIMEOUT", "6"))
WEB_PAGE_FETCH_TIMEOUT = int(os.getenv("WEB_PAGE_FETCH_TIMEOUT", "7"))
WEB_CACHE_TTL = int(os.getenv("WEB_CACHE_TTL", "3600"))
WEB_LOW_RISK_THRESHOLD = float(os.getenv("WEB_LOW_RISK_THRESHOLD", "0.35"))
WEB_HIGH_RISK_THRESHOLD = float(os.getenv("WEB_HIGH_RISK_THRESHOLD", "0.65"))

# Medical Disclaimer
MEDICAL_DISCLAIMER = (
    "This system is an academic research prototype intended for educational and "
    "research purposes. It does not provide medical diagnosis, treatment, or personalized "
    "medical advice. Healthcare information should always be verified with qualified healthcare "
    "professionals and authoritative sources."
)

