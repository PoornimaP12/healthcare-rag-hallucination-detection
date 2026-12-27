# Troubleshooting Guide

## Common Operational Issues & Diagnostic Solutions

### 1. Frontend Shows "Backend Communication Error"
- **Symptom**: Red banner on `/healthcare-qa-demo` stating *"Cannot connect to Healthcare RAG backend"*.
- **Cause**: FastAPI backend is not running on port 8000 or CORS is blocked.
- **Remedy**:
  1. Open a terminal in `backend/` and run:
     ```cmd
     uvicorn app:app --reload --port 8000
     ```
  2. Test liveness in your browser: `http://localhost:8000/health`.
  3. Verify `.env.local` in `frontend/` contains: `NEXT_PUBLIC_API_URL=http://localhost:8000`.

---

### 2. Pytest Fails with `ModuleNotFoundError`
- **Symptom**: Running `pytest tests` raises `ModuleNotFoundError: No module named 'app'` or `'rag'`.
- **Cause**: Python does not automatically include the current working directory in `sys.path` when pytest is invoked directly without python module context.
- **Remedy**: Run pytest with the python module flag:
  ```cmd
  cd backend
  python -m pytest tests
  ```

---

### 3. FAISS Index Missing or Empty
- **Symptom**: `system-status` reports FAISS total vectors = 0, or retrieval returns empty list.
- **Cause**: The pre-built index at `knowledge_base/index/index.faiss` was deleted.
- **Remedy**: Re-index the guideline documents:
  ```cmd
  cd backend
  python -c "from rag.pipeline import HealthcareRAGPipeline; p = HealthcareRAGPipeline(); print('FAISS Indexed:', p.vector_store.index.ntotal)"
  ```

---

### 4. External LLM API Errors
- **Symptom**: `AuthenticationError` or `RateLimitError` from OpenAI.
- **Cause**: Invalid or expired `OPENAI_API_KEY` in `backend/.env`.
- **Remedy**:
  - Check `OPENAI_API_KEY` in `backend/.env`.
  - Or simply clear `OPENAI_API_KEY=`; the system automatically switches to its high-precision **Offline Grounded Extractive Engine** with zero external dependencies.

---

### 5. Port 3000 or 8000 Already in Use (Windows)
- **Symptom**: `[Errno 10048] error while attempting to bind on address ('0.0.0.0', 8000)`.
- **Remedy**:
  Find and terminate the process holding the port:
  ```cmd
  netstat -ano | findstr :8000
  taskkill /PID <PID> /F
  ```
