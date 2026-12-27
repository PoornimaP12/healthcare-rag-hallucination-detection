# Adaptive Correction & Closed-Loop Remediation

## Autonomous Missing-Evidence Query Reformulation and Re-Verification

### 1. The Closed-Loop Concept
Standard LLM re-prompting (e.g., "retry and fix errors") fails because the underlying knowledge deficit in the retrieved context remains identical.

Our adaptive correction architecture treats hallucination mitigation as an **evidence acquisition problem**:
1. Identify exact unsupported clinical claims.
2. Formulate targeted queries targeting those specific missing entities.
3. Retrieve supplemental guideline passages from FAISS.
4. Merge and reconcile initial and newly retrieved evidence.
5. Re-generate a constrained clinical answer.
6. Re-extract claims and execute a **second DBN time-slice ($t=1$)** evaluation.
7. Certify output only if posterior risk satisfies safety thresholds.

---

### 2. Query Reformulation Strategy
The `QueryReformulator` analyzes the original question and the set of unsupported claims:
```python
# Extraction logic
unsupported_entities = extract_clinical_entities(unsupported_claims)
# Construct targeted search query
reformulated_query = f"{original_question} focus: {' '.join(unsupported_entities)}"
```
If an external LLM is configured, a safe, constrained query reformulation prompt is executed:
> *"Extract the specific missing clinical entities from these ungrounded claims and formulate a concise medical search query to find guidelines on these facts."*

---

### 3. Answer Re-Synthesis
The generator is provided with both sets of evidence, explicitly ordered by rank:
- *Prompt constraint*: "Prioritize the newly retrieved guideline passages addressing previously uncertain assertions. Do not include claims not directly verifiable from the combined context."

---

### 4. Re-Verification & Verification Success Criteria
Correction is **NOT** declared successful simply because the answer text has changed.
The revised text is re-submitted to the hallucination detection pipeline:
- Calculates new feature vector $\mathbf{F}_1$.
- Executes DBN step for time-slice $t=1$:
  $$\alpha(H_1) = P(E_1 \mid H_1) \sum_{H_0} P(H_1 \mid H_0) \alpha(H_0)$$
- **SUCCESS**: $R_1 < 0.40$ and $\text{UnsupportedClaimRatio}_1 \le 0.15$.
- **PARTIAL**: $0.40 \le R_1 < 0.70$ (acceptable with caution flags).
- **FAILED**: $R_1 \ge 0.70$ (system declines to give ungrounded advice).
