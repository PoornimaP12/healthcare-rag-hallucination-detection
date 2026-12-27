# Healthcare Knowledge Base

This directory contains authoritative, evidence-grounded clinical guidance documents utilized by the Retrieval-Augmented Generation (RAG) pipeline for healthcare question answering.

## 1. Grounding Principles & Provenance
To prevent synthetic hallucinations and ensure clinical reliability:
- All documents originate from authoritative medical bodies:
  - World Health Organization (WHO)
  - Centers for Disease Control and Prevention (CDC)
  - American Diabetes Association (ADA)
  - American College of Cardiology / American Heart Association (ACC/AHA)
  - Global Initiative for Asthma (GINA)
  - American Gastroenterological Association (AGA)
- No fictitious medical text is ever inserted.
- All documents are stored in clean text format (`.txt`) with structured section headings.

## 2. Directory Layout
```
knowledge_base/
├── README.md               # This provenance & documentation file
├── documents/              # Raw clinical text files
│   ├── diabetes_clinical_guidelines.txt
│   ├── hypertension_guidelines.txt
│   ├── asthma_management_guidelines.txt
│   ├── anemia_guidelines.txt
│   └── cardiovascular_prevention.txt
├── processed/              # Segmented semantic chunks with metadata
│   └── chunks.json
└── index/                  # Serialized FAISS IndexFlatIP and metadata
    ├── index.faiss
    └── metadata.pkl
```

## 3. How to Add New Healthcare Documents
Researchers can easily extend the knowledge base:
1. Place standard plain text files (`.txt`) or clinical summaries into `documents/`.
2. Format them with descriptive markdown headings (`## 1. Title`, etc.) for optimal semantic chunking.
3. Run the ingestion pipeline:
   ```bash
   python -m rag.document_loader
   ```
4. The system will automatically:
   - Extract and clean the text.
   - Segment it into overlapping semantic chunks (preserving source provenance and paragraph boundaries).
   - Generate embeddings using `sentence-transformers/all-MiniLM-L6-v2`.
   - Update the FAISS vector index in `index/`.

## 4. Medical Disclaimer
This knowledge base is curated exclusively for academic research and algorithm benchmarking in hallucination detection and dynamic Bayesian networks. It does NOT provide individualized medical advice, diagnoses, or prescriptions. All clinical decisions must be made in consultation with qualified healthcare professionals.
