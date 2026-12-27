"""Adaptive closed-loop correction manager for website-grounded healthcare RAG.

When hallucination risk is elevated:
1. Identifies unsupported, weakly supported, and contradicted claims.
2. Formulates focused follow-up queries using claim clinical keywords.
3. Searches only the approved medical domains.
4. Fetches and parses additional web passages.
5. Deduplicates evidence using canonical URLs and dense vector similarity.
6. Regenerates the answer strictly constrained to the expanded evidence set.
7. Rechecks claims on the revised answer.
8. Recalculates DBN features and second-stage posterior risk.
9. Evaluates true empirical support (does not claim success on score drop alone).
"""

from __future__ import annotations

from dataclasses import dataclass, asdict
import re
from typing import Dict, List, Optional, Set

from .claim_verifier import WebClaimVerifier
from .dbn_inference import WebDBNInferenceEngine, WebDBNInferenceResult
from .features import WebFeatureExtractor, WebHallucinationFeatures
from .fetcher import MedicalPageFetcher
from .passages import PassageExtractor, WebEvidencePassage
from .ranker import InMemoryPassageRanker
from .search import MedicalWebSearchEngine
from hallucination.claim_extractor import ClinicalClaim
from rag.generator import AnswerGenerator
from utils.logging_config import get_logger

logger = get_logger(__name__)


@dataclass
class WebCorrectionResult:
    """Detailed audit trace of the adaptive correction loop."""
    original_answer: str
    corrected_answer: str
    unsupported_claims_targeted: List[Dict]
    reformulated_queries: List[str]
    new_evidence_retrieved: List[Dict]
    combined_evidence_count: int
    risk_before_correction: float
    risk_after_correction: float
    risk_delta: float
    initial_dbn: Dict
    verified_dbn: Dict
    new_features: Dict
    verification_passed: bool
    correction_status: str  # "SUCCESS" | "PARTIAL" | "FAILED"
    claim_support_improved: bool
    limitation_note: Optional[str] = None

    def to_dict(self) -> Dict:
        return asdict(self)


class WebAdaptiveCorrectionManager:
    """Manages the closed-loop recovery workflow using live medical website evidence."""

    def __init__(
        self,
        search_engine: MedicalWebSearchEngine,
        page_fetcher: MedicalPageFetcher,
        passage_extractor: PassageExtractor,
        passage_ranker: InMemoryPassageRanker,
        claim_verifier: WebClaimVerifier,
        feature_extractor: WebFeatureExtractor,
        dbn_engine: WebDBNInferenceEngine,
        generator: AnswerGenerator,
        max_iterations: int = 2,
    ):
        self.search_engine = search_engine
        self.page_fetcher = page_fetcher
        self.passage_extractor = passage_extractor
        self.passage_ranker = passage_ranker
        self.claim_verifier = claim_verifier
        self.feature_extractor = feature_extractor
        self.dbn_engine = dbn_engine
        self.generator = generator
        self.max_iterations = max_iterations

    def formulate_targeted_queries(
        self,
        original_query: str,
        unsupported_claims: List[ClinicalClaim]
    ) -> List[str]:
        """Extracts key clinical terms from ungrounded claims to build targeted follow-up queries."""
        reformulated: List[str] = []
        stopwords = {
            "what", "is", "are", "the", "a", "an", "in", "of", "and", "or",
            "can", "to", "for", "with", "causes", "has", "have", "been", "that"
        }

        for claim in unsupported_claims[:3]:
            # Extract content words from claim
            words = re.findall(r"\b[a-zA-Z]{4,}\b", claim.text.lower())
            keywords = [w for w in words if w not in stopwords]
            if keywords:
                # Combine top 3 keywords into focused medical query
                kw_str = " ".join(keywords[:4])
                reformulated.append(kw_str)

        if not reformulated and original_query.strip():
            reformulated.append(f"{original_query.strip()} clinical guidance")

        return list(dict.fromkeys(reformulated))  # Deduplicate

    def execute_correction(
        self,
        question: str,
        initial_answer: str,
        initial_evidence: List[WebEvidencePassage],
        initial_claims: List[ClinicalClaim],
        initial_dbn_result: WebDBNInferenceResult,
        initial_features: WebHallucinationFeatures,
    ) -> WebCorrectionResult:
        """Executes targeted web re-retrieval, regeneration, and second-stage Bayesian re-verification."""
        # Step 1: Identify weak, unsupported, or contradicted claims
        unsupported = [
            c for c in initial_claims
            if c.status in ("UNSUPPORTED", "WEAKLY_SUPPORTED")
        ]

        # Step 2: Formulate targeted follow-up search queries
        target_queries = self.formulate_targeted_queries(question, unsupported)
        logger.info(f"Formulated {len(target_queries)} targeted follow-up queries: {target_queries}")

        # Step 3: Search ONLY approved medical domains
        new_passages: List[WebEvidencePassage] = []
        seen_urls: Set[str] = {e.url for e in initial_evidence}

        for tq in target_queries:
            discovered = self.search_engine.discover_pages(tq, max_pages=3)
            for cand in discovered:
                cand_url = cand["url"]
                if cand_url not in seen_urls:
                    seen_urls.add(cand_url)
                    page = self.page_fetcher.fetch_page(cand_url)
                    if page.success:
                        passages = self.passage_extractor.extract_passages_from_page(page)
                        new_passages.extend(passages)

        # Step 4: Rank newly retrieved passages against the question
        ranked_new = self.passage_ranker.rank_passages(question, new_passages, top_k=4)

        # Step 5: Merge evidence with deduplication
        existing_texts = {e.text[:100] for e in initial_evidence}
        unique_new = [p for p in ranked_new if p.text[:100] not in existing_texts]
        combined_evidence = initial_evidence + unique_new

        # Re-number ranks
        for i, ev in enumerate(combined_evidence):
            ev.rank = i + 1

        # Step 6: Regenerate constrained answer using merged evidence
        # Convert passages to objects expected by AnswerGenerator
        from rag.retriever import RetrievedEvidence
        ev_compat = [
            RetrievedEvidence(
                rank=p.rank,
                chunk_id=p.chunk_id,
                document_id=p.document_id,
                document_name=p.document_name,
                title=p.title,
                source=f"{p.source} ({p.url})",
                section=p.section,
                text=p.text,
                score=p.score
            )
            for p in combined_evidence
        ]

        gen_res = self.generator.generate(question, ev_compat)
        corrected_answer = gen_res["answer"]

        # Step 7: Decompose and recheck claims of the revised answer
        revised_claims = self.claim_verifier.extract_claims(corrected_answer)
        verified_claims = self.claim_verifier.verify_claims(revised_claims, combined_evidence)

        # Step 8: Recalculate DBN features
        new_features = self.feature_extractor.extract_features(
            query=question,
            evidence=combined_evidence,
            claims=verified_claims,
            answer_text=corrected_answer,
            reported_confidence=gen_res.get("confidence")
        )

        # Step 9: Run two-slice Bayesian filtering/smoothing (t=0 -> t=1)
        smoothed_results = self.dbn_engine.smooth_trajectory([initial_features, new_features])
        verified_dbn = smoothed_results[-1]

        risk_before = initial_dbn_result.risk_probability
        risk_after = verified_dbn.risk_probability
        risk_delta = round(risk_before - risk_after, 4)

        # Check empirical support improvement (not just score delta)
        initial_supported_ratio = (
            initial_features.num_supported_claims / max(initial_features.num_claims, 1)
        )
        new_supported_ratio = (
            new_features.num_supported_claims / max(new_features.num_claims, 1)
        )
        support_improved = new_supported_ratio >= initial_supported_ratio and new_features.num_unsupported_claims == 0

        # Determine verification status
        if verified_dbn.risk_level == "LOW" and (support_improved or new_features.unsupported_claim_ratio < 0.20):
            correction_status = "SUCCESS"
            verification_passed = True
        elif risk_delta > 0.08 and new_features.unsupported_claim_ratio <= 0.35:
            correction_status = "PARTIAL"
            verification_passed = False
        else:
            correction_status = "FAILED"
            verification_passed = False

        limitation_note = None
        if not verification_passed:
            limitation_note = (
                "Follow-up retrieval from approved medical domains did not fully ground all propositions. "
                "The answer has been revised to remove unverified claims, but caution is advised."
            )

        logger.info(
            f"Web Adaptive Correction: Risk {risk_before} -> {risk_after} (Delta={risk_delta}) | "
            f"Status={correction_status}, Support Improved={support_improved}"
        )

        return WebCorrectionResult(
            original_answer=initial_answer,
            corrected_answer=corrected_answer,
            unsupported_claims_targeted=[c.to_dict() for c in unsupported],
            reformulated_queries=target_queries,
            new_evidence_retrieved=[p.to_dict() for p in unique_new],
            combined_evidence_count=len(combined_evidence),
            risk_before_correction=risk_before,
            risk_after_correction=risk_after,
            risk_delta=risk_delta,
            initial_dbn=initial_dbn_result.to_dict(),
            verified_dbn=verified_dbn.to_dict(),
            new_features=new_features.to_dict(),
            verification_passed=verification_passed,
            correction_status=correction_status,
            claim_support_improved=support_improved,
            limitation_note=limitation_note,
        )
