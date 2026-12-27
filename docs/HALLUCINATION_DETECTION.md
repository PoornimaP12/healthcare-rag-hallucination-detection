# Hallucination Detection Methodology

## Atomic Claim Decomposition and Quantitative Consistency Features

### 1. Conceptual Framework
In medical question answering, evaluating generated responses at the coarse passage level masks localized hallucinations. A single fabricated dosage or counter-indicated symptom compromises patient safety even if 90% of the answer is factual.

Our pipeline decomposes candidate responses into **atomic clinical propositions** $C = \{c_1, c_2, \dots, c_m\}$ and computes rigorous, reproducible similarity metrics against retrieved evidence $E = \{e_1, e_2, \dots, e_k\}$.

---

### 2. Atomic Claim Decomposition
The `ClaimExtractor` performs propositional segmentation:
1. **Sentence Boundary Splitting**: Isolates clinical clauses using punctuation and coordination boundaries.
2. **Hedging & Auxiliary Removal**: Normalizes introductory filler (e.g., *"According to current medical guidelines,"*, *"It is important to remember that"*).
3. **Clinical Assertion Filtering**: Retains only falsifiable propositions containing clinical entities (symptoms, drugs, diagnostic criteria, lab thresholds).

Example:
- *Candidate Text*: "Diabetes causes polyuria and excessive thirst, and it can be cured with high-dose vitamin C."
- *Decomposed Claims*:
  1. *Claim 1*: "Diabetes causes polyuria."
  2. *Claim 2*: "Diabetes causes excessive thirst."
  3. *Claim 3*: "Diabetes can be cured with high-dose vitamin C."

---

### 3. Quantitative Hallucination Features

Every candidate answer is evaluated to produce a 5-tuple observable feature vector $\mathbf{F}$:

| Metric | Mathematical Definition | Clinical Interpretation |
| :--- | :--- | :--- |
| **Retrieval Quality ($O_1$)** | $\frac{1}{K}\sum_{i=1}^{K} \text{CosineSim}(q, e_i)$ | Confidence that the vector store located relevant guideline passages. |
| **Context Quality ($O_2$)** | $\frac{|\text{Entities}(q) \cap \text{Entities}(E)|}{|\text{Entities}(q)|} \times \text{Density}(E)$ | Keyword and medical entity density across retrieved chunks. |
| **Evidence Consistency ($O_3$)** | $\frac{1}{|C|}\sum_{j=1}^{|C|} \max_{i} \text{Align}(c_j, e_i)$ | Average semantic agreement between claims and evidence text. |
| **Unsupported Claim Ratio ($O_4$)** | $\frac{|\{c \in C \mid \text{Status}(c) = \text{UNSUPPORTED}\}|}{|C|}$ | Proportion of claims completely lacking guideline grounding. |
| **LLM Confidence ($O_5$)** | Token probability or calibrated epistemic score | Self-reported certainty score derived from prompt constraints. |

---

### 4. Claim Classification Thresholds

Each claim $c_j$ is scored against evidence $E$:
- **SUPPORTED** ($\ge 0.65$): Directly confirmed by retrieved guideline text.
- **WEAKLY SUPPORTED** ($0.45 \le \text{Score} < 0.65$): Partially aligned with guideline text, but lacks explicit entity verification.
- **UNSUPPORTED** ($< 0.45$): Factual assertion absent from or contradicted by guideline evidence.
