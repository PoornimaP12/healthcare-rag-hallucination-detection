"""FastAPI Application entrypoint for Healthcare RAG Backend.

Features:
- CORS middleware enabled for Next.js frontend (localhost:3000).
- Lifespan context manager for warm model loading and index verification.
- Central error handlers and medical disclaimer headers.
"""

from __future__ import annotations

import contextlib
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import uvicorn

from api.routes import router, set_pipeline
from config import MEDICAL_DISCLAIMER
from rag.pipeline import HealthcareRAGPipeline
from web_rag.pipeline import WebsiteHealthcareRAGPipeline
from utils.logging_config import setup_logging, get_logger

# Initialize structured logging
setup_logging()
logger = get_logger("healthcare_rag_app")


@contextlib.asynccontextmanager
async def lifespan(app: FastAPI):
    """Initializes models, indexes, and pipelines during application startup."""
    logger.info("Initializing Healthcare RAG systems during startup...")
    web_pipeline = WebsiteHealthcareRAGPipeline()
    local_pipeline = HealthcareRAGPipeline()
    set_pipeline(local_pipeline=local_pipeline, web_pipeline=web_pipeline)
    logger.info("Healthcare RAG systems fully initialized (Default Active: Trusted Medical Web RAG).")
    yield
    logger.info("Shutting down Healthcare RAG backend...")


app = FastAPI(
    title="Healthcare RAG Hallucination Detection & Adaptive Correction API",
    description="Evidence-grounded clinical question answering with Dynamic Bayesian Network risk estimation.",
    version="1.0.0-academic",
    lifespan=lifespan
)

# Configure CORS for local Next.js frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:8000",
        "*"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def add_disclaimer_header(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Medical-Disclaimer"] = MEDICAL_DISCLAIMER[:120] + "..."
    return response


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error(f"Unhandled error processing {request.url.path}: {exc}", exc_info=True)
    return JSONResponse(
        status_code=500,
        content={"detail": "Internal Server Error", "error": str(exc)}
    )


# Mount routes
app.include_router(router)


if __name__ == "__main__":
    uvicorn.run("app:app", host="0.0.0.0", port=8000, reload=True)
