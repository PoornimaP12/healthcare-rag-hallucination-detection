# Installation & Setup Guide

## Healthcare RAG System (Windows & Cross-Platform)

### 1. Prerequisites
- **Python**: Version 3.11 or higher (`python --version`)
- **Node.js**: Version 18.18 or higher / Node 20 LTS (`node --version`)
- **Package Manager**: npm or yarn
- **Git** (optional)

---

### 2. Quick Start on Windows

Three automated startup scripts are provided in the project root:
- `start_backend.bat`: Configures environment and starts the FastAPI server on port 8000.
- `start_frontend.bat`: Installs dependencies (if needed) and launches Next.js on port 3000.
- `start_all.bat`: Launches both backend and frontend in separate command prompt windows.

---

### 3. Step-by-Step Manual Installation

#### Backend Setup

1. Open PowerShell or Command Prompt and navigate to the backend directory:
   ```cmd
   cd backend
   ```

2. Create a virtual environment:
   ```cmd
   python -m venv .venv
   ```

3. Activate the virtual environment:
   - **Windows CMD**:
     ```cmd
     .venv\Scripts\activate.bat
     ```
   - **Windows PowerShell**:
     ```powershell
     .venv\Scripts\Activate.ps1
     ```
   - **macOS / Linux**:
     ```bash
     source .venv/bin/activate
     ```

4. Install dependencies:
   ```cmd
   pip install --upgrade pip
   pip install -r requirements.txt
   ```

5. Configure environment variables:
   Copy `.env.example` to `.env`:
   ```cmd
   copy .env.example .env
   ```
   *(Optionally add your `OPENAI_API_KEY` if you wish to use an external OpenAI LLM; otherwise, the system operates seamlessly with its built-in offline grounded clinical extractive engine).*

6. Start the FastAPI backend:
   ```cmd
   uvicorn app:app --reload --port 8000
   ```
   Verify at `http://localhost:8000/health` and documentation at `http://localhost:8000/docs`.

---

#### Frontend Setup

1. Open a new terminal and navigate to the frontend directory:
   ```cmd
   cd frontend
   ```

2. Install dependencies:
   ```cmd
   npm install
   ```

3. Configure environment variables:
   Copy `.env.local.example` to `.env.local`:
   ```cmd
   copy .env.local.example .env.local
   ```
   Ensure `NEXT_PUBLIC_API_URL=http://localhost:8000`.

4. Start the Next.js development server:
   ```cmd
   npm run dev
   ```
   Access the dashboard at `http://localhost:3000`.

---

### 4. Verifying Installation & Tests

Execute backend automated test suite:
```cmd
cd backend
python -m pytest tests
```
Expected output:
```
============================= 14 passed =============================
```
