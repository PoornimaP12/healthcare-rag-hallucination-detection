# Limitations & Assumptions

## Scope, Boundary Conditions, and Future Work

### 1. Prototype Scope
This system is an **academic research prototype** designed to investigate probabilistic hallucination modeling and closed-loop adaptive remediation in retrieval-augmented clinical systems. It is not approved for patient diagnosis, drug prescription, or acute emergency care.

---

### 2. Methodological Assumptions & Limitations

1. **Conditional Probability Tables (CPTs)**:
   The current conditional probability distributions for the 2-Time-Slice Dynamic Bayesian Network are structured from expert clinical heuristic priors. While mathematically sound and conservative, they have not yet been trained on a multi-center annotated clinical trial corpus. Future work should estimate these via Expectation-Maximization on Med-HALT or PubMedQA.

2. **Knowledge Base Coverage**:
   The current guideline corpus contains authoritative primary guidelines for five chronic conditions: Type 2 Diabetes, Essential Hypertension, Persistent Asthma, Iron Deficiency Anemia, and Cardiovascular Prevention. Queries outside these domains will exhibit lower retrieval quality and higher posterior hallucination risk.

3. **Atomic Claim Decomposition Heuristics**:
   Claim decomposition utilizes syntactic boundary parsing and clinical entity matching. For highly convoluted multi-clause clinical sentences with nested negations, proposition boundaries may occasionally split non-atomic clauses.

4. **Single-Turn vs. Multi-Turn Inference**:
   The primary pipeline evaluates single-turn clinical queries. Dynamic Bayesian state tracking across multi-turn patient consultations represents an active direction for ongoing research.

5. **Hardware Constraints**:
   Dense vector embeddings are computed on CPU by default using `all-MiniLM-L6-v2`. While lightweight and fast (typically < 100ms per query on modern CPUs), larger clinical embedding models (such as BioLinkBERT or PubMedBERT) would require GPU acceleration for real-time throughput.
