# Evaluation Methodology & Benchmark Guide

## Empirical Verification, Retrieval Metrics, and Faithfulness Scoring

### 1. Academic Integrity Standard
In accordance with rigorous scientific practices, this project strictly prohibits fabricated or randomly hallucinated benchmark scores.
- If no evaluation benchmark has been executed on the system, the dashboard explicitly displays: **"Not yet evaluated"**.
- When the benchmark is triggered (via UI or `POST /evaluation/run`), the pipeline executes real inference over curated benchmark questions and calculates exact mathematical metrics.

---

### 2. Evaluated Metrics

#### A. Retrieval Performance
- **Precision@K**: Fraction of retrieved chunks in top-K that belong to the relevant clinical guideline:
  $$\text{Precision@K} = \frac{|\text{Retrieved}_K \cap \text{Relevant}|}{K}$$
- **Recall@K**: Fraction of total relevant guideline chunks retrieved in top-K:
  $$\text{Recall@K} = \frac{|\text{Retrieved}_K \cap \text{Relevant}|}{|\text{Relevant}|}$$
- **Mean Reciprocal Rank (MRR)**: Reciprocal rank of the first relevant guideline chunk across evaluation queries:
  $$\text{MRR} = \frac{1}{|Q|} \sum_{i=1}^{|Q|} \frac{1}{\text{rank}_i}$$

#### B. Answer Faithfulness & Grounding
- **Claim Faithfulness**: Proportion of generated atomic clinical propositions that are certified as `SUPPORTED` by retrieved guideline passages:
  $$\text{Faithfulness} = \frac{|\{c \in C \mid \text{Status}(c) = \text{SUPPORTED}\}|}{|C|}$$

#### C. Adaptive Remediation Performance
- **Mean Risk Before Correction**: Average DBN posterior risk probability of initial candidate answers.
- **Mean Risk After Correction**: Average DBN posterior risk probability after targeted query reformulation, re-retrieval, and re-verification.
- **Verification Success Rate**: Proportion of high-risk cases that successfully achieve $R_1 < 0.40$ upon re-verification.

---

### 3. Executing the Evaluation Benchmark

#### Option 1: Via Dashboard
Navigate to `http://localhost:3000/evaluation` and click **"Run Evaluation Benchmark"**.

#### Option 2: Via REST API
```bash
curl -X POST http://localhost:8000/evaluation/run
```

#### Option 3: Via Python Command
```bash
cd backend
python -c "from evaluation.evaluator import PipelineEvaluator; from rag.pipeline import HealthcareRAGPipeline; p = HealthcareRAGPipeline(); print(PipelineEvaluator(pipeline=p).run_benchmark())"
```
The results are saved to `backend/data/evaluation/evaluation_results.json` and persist across server restarts.
