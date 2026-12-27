# RAG Pipeline Technical Documentation

## Healthcare Knowledge Base, Embeddings, and FAISS Vector Retrieval

### 1. Ingestion Pipeline Overview

The clinical RAG ingestion pipeline processes authoritative healthcare guidelines into searchable dense vector representations:

```
[ Clinical Guidelines (.txt, .md) ]
                │
                ▼
      [ DocumentLoader ]
                │
                ▼
       [ Text Cleaning ] (normalize whitespace, strip non-UTF8)
                │
                ▼
    [ Sliding Window Chunker ] (500 tokens, 100 token overlap)
                │
                ▼
   [ Sentence-Transformers ] (all-MiniLM-L6-v2, 384 dimensions)
                │
                ▼
    [ FAISS IndexFlatIP ] (L2-normalized inner product cosine space)
                │
                ▼
      [ Metadata Store ] (Pickle serialization of chunk dictionaries)
```

---

### 2. Authoritative Clinical Guideline Corpus

The system indexes guidelines from reputable international healthcare authorities:
1. **ADA Standards of Care in Diabetes (2024)**: Diagnostic thresholds (HbA1c >= 6.5%, FPG >= 126 mg/dL), microvascular complication monitoring, and metformin pharmacological initiation.
2. **ACC/AHA Hypertension Guidelines (2023)**: Blood pressure categorization (Stage 1: 130-139 / 80-89 mmHg, Stage 2: >= 140 / >= 90 mmHg), DASH diet recommendations, first-line antihypertensive classes (thiazides, CCBs, ACEi/ARBs).
3. **GINA Global Strategy for Asthma Management (2023)**: Stepwise therapeutic management, low-dose ICS-formoterol reliever strategy, and acute exacerbation indicators.
4. **WHO Guidelines on Iron Deficiency Anemia (2022)**: Hemoglobin thresholds (< 12 g/dL non-pregnant women, < 13 g/dL men), oral elemental iron supplementation, and dietary absorption enhancers.
5. **AHA/ACC Cardiovascular Primary Prevention Guidelines (2023)**: ASCVD 10-year risk assessment, lipid management, statin therapy indications, and lifestyle interventions.

---

### 3. Chunking Strategy & Metadata Preservation

Each passage is extracted using a sliding token window with the following structure:
```python
class DocumentChunk:
    chunk_id: str          # e.g., "ada_diabetes_chunk_004"
    document_id: str       # e.g., "diabetes_clinical_guidelines"
    document_name: str     # Human-readable title
    source: str            # e.g., "ADA Standards of Care 2024"
    section: str           # e.g., "Diagnostic Criteria & Glycemic Targets"
    text: str              # Cleaned clinical text chunk
    start_char: int
    end_char: int
    metadata: dict
```

---

### 4. Dense Vector Space & FAISS Configuration

- **Embedding Model**: `sentence-transformers/all-MiniLM-L6-v2`
- **Dimensionality**: 384 dimensions
- **Vector Space**: Cosine similarity via L2-normalized Euclidean Inner Product (`faiss.IndexFlatIP`)
- **Query Vectorization**: Queries are L2-normalized prior to search:
  $$v_{\text{query}} = \frac{E(q)}{\|E(q)\|_2}$$
- **Top-K Search**: Top-5 passages are retrieved by default (`TOP_K=5`).
