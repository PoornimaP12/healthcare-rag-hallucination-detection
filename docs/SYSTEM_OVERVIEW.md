# System Overview

## Hallucination Detection and Adaptive Correction for Retrieval-Augmented Generation in Healthcare

### 1. Abstract & Core Idea
Standard Retrieval-Augmented Generation (RAG) reduces large language model (LLM) hallucinations by supplying reference context. However, in high-stakes clinical domains, imperfect retrieval, guideline ambiguities, or complex multi-hop queries frequently cause standard RAG systems to fabricate diagnostic recommendations or pharmaceutical regimens.

This academic research prototype implements an end-to-end evidence-grounded healthcare question-answering architecture featuring:
1. **Dense Semantic Retrieval**: High-precision vector search via FAISS and `sentence-transformers/all-MiniLM-L6-v2` over authoritative clinical guidelines (ADA, ACC, GINA, WHO).
2. **Constrained Clinical Synthesis**: Generation strictly bounded by guideline context with mandatory disclaimer headers and refusal mechanisms.
3. **Atomic Claim Decomposition**: Automated proposition extraction to evaluate empirical semantic agreement at the claim level.
4. **Dynamic Bayesian Network (DBN)**: A 2-Time-Slice Dynamic Bayesian Network (2-TBN) that fuses multi-source signals (retrieval quality, context density, claim consistency, unsupported claim ratio, LLM confidence) to estimate latent hallucination risk.
5. **Adaptive Closed-Loop Correction**: Autonomous remediation triggered when posterior risk reaches or exceeds defined thresholds (\(\ge 0.70\)), executing targeted query reformulation, re-retrieval of missing facts, evidence reconciliation, and multi-slice re-verification.

---

### 2. High-Level Architectural Flow

```
[ CLINICAL QUESTION ]
        │
        ▼
[ QUERY PROCESSING & NORMALIZATION ]
        │
        ▼
[ DENSE RETRIEVAL (FAISS + MiniLM-L6-v2) ]
        │
        ▼
[ RETRIEVED GUIDELINE EVIDENCE (Top-K) ]
        │
        ▼
[ EVIDENCE-CONSTRAINED GENERATION (LLM) ]
        │
        ▼
[ ATOMIC CLAIM DECOMPOSITION ]
        │
        ▼
[ SEMANTIC CONSISTENCY & FEATURE EXTRACTION ]
        │
        ▼
[ DYNAMIC BAYESIAN NETWORK (2-TBN) ]
        │
        ▼
[ POSTERIOR HALLUCINATION RISK P(H_t) ]
        │
        ▼
    [ DECISION ENGINE ]
      /             \
  Risk < 0.70      Risk >= 0.70
     /               \
[ ACCEPT / CAUTION ]  [ ADAPTIVE CORRECTION ]
                             │
                      [ CLAIM ANALYSIS & ENTITY ISOLATION ]
                             │
                      [ TARGETED QUERY REFORMULATION ]
                             │
                      [ RE-RETRIEVAL FROM FAISS ]
                             │
                      [ EVIDENCE MERGER & RECONCILIATION ]
                             │
                      [ CONSTRAINED ANSWER CORRECTION ]
                             │
                      [ 2ND DBN TIME-SLICE RE-VERIFICATION ]
                             │
                      [ FINAL GROUNDED ANSWER ]
```

---

### 3. Component Breakdown

| Subsystem | Module | Role |
| :--- | :--- | :--- |
| **Knowledge Base** | `rag/document_loader.py` | Loads authoritative clinical guidelines, extracts text, preserves section metadata. |
| **Chunker** | `rag/chunker.py` | Sliding window chunking (500 tokens, 100 token overlap) preserving clinical headers. |
| **Vector Index** | `rag/vector_store.py` | FAISS `IndexFlatIP` indexing 384-dimensional normalized vector embeddings. |
| **Retriever** | `rag/retriever.py` | Executes top-K cosine similarity searches and formats evidence objects. |
| **Synthesis Engine** | `rag/generator.py` | LLM abstraction with pluggable OpenAI provider and offline grounded extractive engine. |
| **Claim Extractor** | `hallucination/claim_extractor.py` | Decomposes answers into atomic clinical propositions. |
| **Consistency Analyzer** | `hallucination/consistency.py` | Evaluates token alignment and cosine similarity between claims and evidence. |
| **Feature Extractor** | `hallucination/features.py` | Computes retrieval quality, context quality, consistency, and unsupported claim ratio. |
| **DBN Engine** | `dbn/model.py`, `dbn/inference.py` | 2-Time-Slice graphical model executing forward filtering and backward smoothing. |
| **Correction Manager** | `correction/` | Executes targeted query reformulation, re-retrieval, correction, and verification. |
| **Evaluation Harness** | `evaluation/` | Benchmarks retrieval metrics (Precision@K, Recall@K, MRR), faithfulness, and risk delta. |

---

### 4. Mathematical Foundation of the DBN

Let \(H_t \in \{\text{LOW}, \text{MEDIUM}, \text{HIGH}\}\) denote the latent hallucination state at stage \(t \in \{0, 1\}\).
Observable evidence nodes at stage \(t\) are defined as:
- \(O_1\): Retrieval Quality (FAISS mean cosine similarity)
- \(O_2\): Context Quality (medical keyword and entity coverage)
- \(O_3\): Answer-Evidence Consistency (claim entailment)
- \(O_4\): Unsupported Claim Ratio (fraction of unsupported propositions)
- \(O_5\): LLM Epistemic Confidence

The joint posterior probability is formulated via forward filtering:
$$\alpha(H_t) = P(E_t \mid H_t) \sum_{H_{t-1}} P(H_t \mid H_{t-1}) \alpha(H_{t-1})$$

When post-correction verification completes, backward smoothing updates the initial risk:
$$\gamma(H_0) \propto \alpha(H_0) \sum_{H_1} P(H_1 \mid H_0) P(E_1 \mid H_1)$$
