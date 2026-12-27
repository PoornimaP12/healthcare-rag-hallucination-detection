"""LLM generation provider abstraction for Healthcare RAG.

Supports Google Gemini, OpenAI, Groq, with an intelligent offline
evidence-grounded extractive fallback when API keys are not yet configured.
"""

from __future__ import annotations

import os
import re
from abc import ABC, abstractmethod
from typing import Dict, List, Optional

from config import (
    GEMINI_API_KEY,
    GEMINI_MODEL,
    GENERATION_TEMPERATURE,
    GROQ_API_KEY,
    GROQ_MODEL,
    LLM_PROVIDER,
    MEDICAL_DISCLAIMER,
    OPENAI_API_KEY,
    OPENAI_MODEL,
)
from rag.retriever import RetrievedEvidence
from utils.logging_config import get_logger

logger = get_logger(__name__)

CLINICAL_SYSTEM_PROMPT = f"""You are a rigorous, evidence-grounded clinical AI assistant.
Your answers must strictly adhere to the following medical and scientific guidelines:
1. Answer ONLY using the facts explicitly stated in the provided Retrieved Evidence.
2. Do NOT invent, extrapolate, or introduce unsupported clinical claims or fictitious medical facts.
3. If the provided evidence is insufficient or does not address the question, state:
   "The available clinical guidelines do not provide sufficient evidence to answer this question."
4. Do NOT formulate personal medical diagnoses or prescribe individual drug regimens.
5. Present information educationally, objectively, and factually.
6. Reference evidence excerpts by bracketed citation markers (e.g., [Evidence 1], [Evidence 2]) corresponding to the evidence provided.
7. Always append or maintain awareness of the standard medical disclaimer:
   "{MEDICAL_DISCLAIMER}"
"""


class LLMProvider(ABC):
    """Abstract base class for LLM generation engines."""

    @abstractmethod
    def generate_answer(self, question: str, evidence: List[RetrievedEvidence]) -> Dict:
        """Generates a grounded response given query and retrieved evidence."""
        pass


class GeminiProvider(LLMProvider):
    """Google Gemini generation provider."""

    def __init__(self, api_key: str = GEMINI_API_KEY, model_name: str = GEMINI_MODEL):
        self.api_key = api_key
        self.model_name = model_name

    def generate_answer(self, question: str, evidence: List[RetrievedEvidence]) -> Dict:
        try:
            # Try new google-genai SDK first
            try:
                from google import genai
                client = genai.Client(api_key=self.api_key)
                context_block = "\n\n".join([
                    f"[Evidence {i+1}] ({e.title} - {e.section}):\n{e.text}"
                    for i, e in enumerate(evidence)
                ])
                prompt = (
                    f"{CLINICAL_SYSTEM_PROMPT}\n\n"
                    f"RETRIEVED CLINICAL EVIDENCE:\n{context_block}\n\n"
                    f"PATIENT / USER QUESTION:\n{question}\n\n"
                    f"GROUNDED CLINICAL ANSWER:"
                )
                response = client.models.generate_content(
                    model=self.model_name,
                    contents=prompt,
                )
                return {
                    "answer": response.text.strip(),
                    "provider": "gemini",
                    "model": self.model_name,
                    "confidence": 0.92,
                    "is_fallback": False
                }
            except ImportError:
                # Fallback to google.generativeai
                import google.generativeai as genai_legacy
                genai_legacy.configure(api_key=self.api_key)
                model = genai_legacy.GenerativeModel(
                    model_name=self.model_name,
                    system_instruction=CLINICAL_SYSTEM_PROMPT
                )
                context_block = "\n\n".join([
                    f"[Evidence {i+1}] ({e.title} - {e.section}):\n{e.text}"
                    for i, e in enumerate(evidence)
                ])
                prompt = f"RETRIEVED CLINICAL EVIDENCE:\n{context_block}\n\nQUESTION: {question}"
                response = model.generate_content(prompt)
                return {
                    "answer": response.text.strip(),
                    "provider": "gemini",
                    "model": self.model_name,
                    "confidence": 0.90,
                    "is_fallback": False
                }
        except Exception as exc:
            logger.error(f"Gemini generation error: {exc}")
            raise


class OpenAIProvider(LLMProvider):
    """OpenAI generation provider."""

    def __init__(self, api_key: str = OPENAI_API_KEY, model_name: str = OPENAI_MODEL):
        self.api_key = api_key
        self.model_name = model_name

    def generate_answer(self, question: str, evidence: List[RetrievedEvidence]) -> Dict:
        from openai import OpenAI
        client = OpenAI(api_key=self.api_key)
        context_block = "\n\n".join([
            f"[Evidence {i+1}] ({e.title} - {e.section}):\n{e.text}"
            for i, e in enumerate(evidence)
        ])
        user_msg = f"RETRIEVED EVIDENCE:\n{context_block}\n\nQUESTION:\n{question}"
        response = client.chat.completions.create(
            model=self.model_name,
            temperature=GENERATION_TEMPERATURE,
            messages=[
                {"role": "system", "content": CLINICAL_SYSTEM_PROMPT},
                {"role": "user", "content": user_msg}
            ]
        )
        return {
            "answer": response.choices[0].message.content.strip(),
            "provider": "openai",
            "model": self.model_name,
            "confidence": 0.91,
            "is_fallback": False
        }


class GroqProvider(LLMProvider):
    """Groq Cloud generation provider."""

    def __init__(self, api_key: str = GROQ_API_KEY, model_name: str = GROQ_MODEL):
        self.api_key = api_key
        self.model_name = model_name

    def generate_answer(self, question: str, evidence: List[RetrievedEvidence]) -> Dict:
        from groq import Groq
        client = Groq(api_key=self.api_key)
        context_block = "\n\n".join([
            f"[Evidence {i+1}] ({e.title} - {e.section}):\n{e.text}"
            for i, e in enumerate(evidence)
        ])
        user_msg = f"RETRIEVED EVIDENCE:\n{context_block}\n\nQUESTION:\n{question}"
        response = client.chat.completions.create(
            model=self.model_name,
            temperature=GENERATION_TEMPERATURE,
            messages=[
                {"role": "system", "content": CLINICAL_SYSTEM_PROMPT},
                {"role": "user", "content": user_msg}
            ]
        )
        return {
            "answer": response.choices[0].message.content.strip(),
            "provider": "groq",
            "model": self.model_name,
            "confidence": 0.90,
            "is_fallback": False
        }


class ExtractiveGroundedFallbackProvider(LLMProvider):
    """Deterministic offline extractive synthesizer.
    
    Used when external API keys are unavailable or network calls fail.
    Extracts high-relevance sentences directly from retrieved evidence chunks,
    guaranteeing 100% evidence-grounded answers without hallucinations.
    """

    def generate_answer(self, question: str, evidence: List[RetrievedEvidence]) -> Dict:
        if not evidence:
            return {
                "answer": (
                    "No relevant clinical guidelines were found in the knowledge base "
                    "to answer this question."
                ),
                "provider": "fallback_extractive",
                "model": "offline-rule-based-synthesizer",
                "confidence": 0.50,
                "is_fallback": True
            }

        # Extract high-salience sentences from the top retrieved chunks
        q_terms = set(re.findall(r"\w+", question.lower())) - {
            "what", "are", "common", "how", "is", "the", "in", "of", "and", "can", "for", "to", "a", "an"
        }

        extracted_sentences = []
        for i, ev in enumerate(evidence[:3]):
            sentences = re.split(r"(?<=[.!?])\s+", ev.text)
            for s in sentences:
                s_clean = s.strip()
                if len(s_clean) < 25:
                    continue
                s_terms = set(re.findall(r"\w+", s_clean.lower()))
                overlap = len(q_terms.intersection(s_terms))
                if overlap > 0 or len(extracted_sentences) < 2:
                    extracted_sentences.append(f"{s_clean} [Evidence {i+1}]")
                if len(extracted_sentences) >= 4:
                    break
            if len(extracted_sentences) >= 5:
                break

        if not extracted_sentences:
            extracted_sentences = [f"{evidence[0].text[:300]}... [Evidence 1]"]

        body = " ".join(extracted_sentences[:4])
        disclaimer_note = f"\n\n*Clinical Note*: {MEDICAL_DISCLAIMER}"
        final_answer = f"{body}{disclaimer_note}"

        return {
            "answer": final_answer,
            "provider": "fallback_extractive",
            "model": "offline-grounded-synthesizer",
            "confidence": 0.85,
            "is_fallback": True
        }


class AnswerGenerator:
    """Unified generator coordinating LLM providers with automatic fallback."""

    def __init__(self):
        self.provider_name = LLM_PROVIDER
        self.primary_provider = self._init_primary_provider()
        self.fallback_provider = ExtractiveGroundedFallbackProvider()

    def _init_primary_provider(self) -> Optional[LLMProvider]:
        try:
            if self.provider_name == "gemini" and GEMINI_API_KEY:
                return GeminiProvider(api_key=GEMINI_API_KEY)
            elif self.provider_name == "openai" and OPENAI_API_KEY:
                return OpenAIProvider(api_key=OPENAI_API_KEY)
            elif self.provider_name == "groq" and GROQ_API_KEY:
                return GroqProvider(api_key=GROQ_API_KEY)
            # If default is gemini but groq key is present, use groq
            elif GROQ_API_KEY:
                return GroqProvider(api_key=GROQ_API_KEY)
            elif OPENAI_API_KEY:
                return OpenAIProvider(api_key=OPENAI_API_KEY)
            elif GEMINI_API_KEY:
                return GeminiProvider(api_key=GEMINI_API_KEY)
        except Exception as exc:
            logger.warning(f"Could not initialize primary LLM provider '{self.provider_name}': {exc}")
        return None

    def generate(self, question: str, evidence: List[RetrievedEvidence]) -> Dict:
        """Attempts generation with primary provider, falling back to extractive engine if unavailable."""
        if self.primary_provider:
            try:
                return self.primary_provider.generate_answer(question, evidence)
            except Exception as exc:
                logger.warning(f"Primary LLM generation failed ({exc}). Engaging extractive fallback engine.")

        # If primary provider not configured or failed, use extractive fallback
        return self.fallback_provider.generate_answer(question, evidence)
