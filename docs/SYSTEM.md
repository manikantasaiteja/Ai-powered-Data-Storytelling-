# StoryMind — AI-Powered Data Storytelling System

> Full technical documentation of the entire system as of June 2026.

---

## Table of Contents

1. [Overview](#1-overview)
2. [Architecture](#2-architecture)
3. [Project Structure](#3-project-structure)
4. [Backend](#4-backend)
   - [Configuration & Environment](#41-configuration--environment)
   - [API Endpoints](#42-api-endpoints)
   - [LLM Client Factory](#43-llm-client-factory)
   - [Agentic Pipeline (LangGraph)](#44-agentic-pipeline-langgraph)
   - [SCADS AI Endpoints](#45-scads-ai-endpoints)
   - [Database (Supabase)](#46-database-supabase)
5. [Frontend](#5-frontend)
   - [Story Tabs](#51-story-tabs)
   - [API Layer](#52-api-layer)
6. [LLM Providers](#6-llm-providers)
7. [Data Formats Supported](#7-data-formats-supported)
8. [Running Locally](#8-running-locally)
9. [Dependencies](#9-dependencies)

---

## 1. Overview

StoryMind is a full-stack AI application that turns raw CSV datasets into compelling, human-readable data stories. Users upload a CSV, and the system generates narratives through four distinct pipelines, each using a different LLM strategy and level of depth.

**Tech Stack**
- Backend: Python · FastAPI · LangGraph · LangChain
- Frontend: React · TypeScript · Vite · Recharts · Tailwind CSS
- LLMs: Google Gemini · SCADS (gemma-4-31B-it) · Ollama (local) · HuggingFace
- Storage: Supabase (optional, gracefully skipped if unconfigured)

---

## 2. Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        React Frontend                        │
│  Upload CSV → Dashboard → Stories (5 tabs) → PDF Export     │
└────────────────────────┬────────────────────────────────────┘
                         │ HTTP / Axios
┌────────────────────────▼────────────────────────────────────┐
│                     FastAPI Backend                          │
│                                                              │
│  POST /api/upload          → CSV ingestion (in-memory store) │
│  GET  /api/summary/:id     → statistical summary             │
│  POST /api/story/basic     → single-prompt story (Gemini)    │
│  POST /api/story/scads     → SCADS multi-role (compact data) │
│  POST /api/story/scads/basic → SCADS multi-role (rich data)  │
│  POST /api/agentic/generate-story → LangGraph pipeline       │
└──────────┬────────────────────────┬────────────────────────--┘
           │                        │
    ┌──────▼──────┐        ┌────────▼────────────────────────┐
    │  SCADS LLM  │        │   LangGraph ReAct Pipeline       │
    │ gemma-4-31B │        │                                  │
    │ (OpenAI API)│        │  data_analysis_agent  (step 2)   │
    └─────────────┘        │  story_drafter_agent  (step 4)   │
                           │  emotional_moderator  (step 5)   │
    ┌─────────────┐        │  fact_checker_agent   (step 6)   │
    │  Gemini /   │        │  refiner_agent        (step 7)   │
    │  Ollama /   │◄───────│  (loop ≤3× if score ≤ 8/10)     │
    │  HF Space   │        └─────────────────────────────────-┘
    └─────────────┘
           │
    ┌──────▼──────┐
    │  Supabase   │  (optional — silent no-op if unconfigured)
    └─────────────┘
```

### 8-Step Pipeline (TU Dresden diagram)

| Step | Component | Description |
|------|-----------|-------------|
| 1 | `POST /api/upload` | CSV ingestion, UUID assignment, in-memory store |
| 2 | `data_analysis_agent` | Identifies patterns, produces structured bullet analysis |
| 3 | `orchestrator.run_pipeline()` | LangGraph graph compilation & invocation |
| 4 | `story_drafter_agent` | Writes 4-paragraph narrative from analysis |
| 5 | `emotional_moderator_agent` | Re-tones story to be empathetic, non-blaming |
| 6 | `fact_checker_agent` | Scores 0–10 across 5 dimensions, gives feedback |
| 7 | `refiner_agent` | Rewrites story addressing feedback (max 3 iterations) |
| 8 | Supabase + React UI | Persists story, surfaces to frontend with agent trace |

---

## 3. Project Structure

```
Ai-powered-Data-Storytelling-/
├── backend/
│   ├── app/
│   │   ├── main.py                  # FastAPI app, CORS, router registration
│   │   ├── config.py                # All env vars (Gemini, SCADS, Ollama, Supabase)
│   │   ├── database.py              # Supabase helpers (silent no-op if unconfigured)
│   │   ├── agents/
│   │   │   ├── state.py             # LangGraph StoryState TypedDict
│   │   │   ├── llm_client.py        # LLM factory (Gemini / Ollama / HF)
│   │   │   ├── orchestrator.py      # LangGraph graph + stats extractor
│   │   │   ├── data_analysis_agent.py
│   │   │   ├── story_drafter_agent.py
│   │   │   ├── emotional_moderator_agent.py
│   │   │   ├── fact_checker_agent.py
│   │   │   └── refiner_agent.py
│   │   └── routers/
│   │       ├── upload.py            # POST /api/upload, in-memory _store dict
│   │       ├── summary.py           # GET  /api/summary/{dataset_id}
│   │       ├── story.py             # POST /api/story/basic (simple + scads prompt)
│   │       ├── scads.py             # POST /api/story/scads + /api/story/scads/basic
│   │       └── agentic.py           # POST /api/agentic/generate-story
│   ├── .env                         # Local secrets (not committed)
│   ├── .env.example
│   └── requirements.txt
├── frontend/
│   └── src/
│       ├── App.tsx
│       ├── components/
│       │   ├── StoriesSection.tsx   # All 5 story tabs + agent trace
│       │   ├── Charts.tsx           # Recharts dashboard visualisations
│       │   ├── AgentTrace.tsx       # Pipeline step visualiser
│       │   ├── PdfUploader.tsx      # PDF text extraction
│       │   ├── StatCard.tsx
│       │   └── UploadSection.tsx
│       ├── lib/
│       │   ├── api.ts               # All Axios API calls
│       │   ├── chartContext.tsx     # Chart screenshot context
│       │   ├── downloadPdf.ts       # jsPDF story export
│       │   └── mockData.ts          # Demo mode data
│       └── hooks/
│           ├── useChartCapture.ts
│           └── useTheme.ts
├── data/
│   ├── screen_time_data.csv
│   └── analyze_screen_time.py
├── hf-space/                        # HuggingFace Spaces deployment copy
└── docs/
    └── SYSTEM.md                    # ← this file
```

---

## 4. Backend

### 4.1 Configuration & Environment

All config lives in `backend/app/config.py`, loaded from `.env` via `python-dotenv`.

| Variable | Default | Purpose |
|----------|---------|---------|
| `GEMINI_API_KEY` | `""` | Google AI Studio key for Gemini LLM |
| `GEMINI_MODEL` | `gemini-2.5-flash-lite-preview-06-17` | Gemini model name |
| `SCADS_BASE_URL` | `https://llm.scads.ai/v1` | SCADS OpenAI-compat endpoint |
| `SCADS_API_KEY` | hardcoded default | SCADS access key |
| `SCADS_MODEL` | `google/gemma-4-31B-it` | Model served by SCADS |
| `OLLAMA_BASE_URL` | `http://localhost:11434` | Local Ollama server |
| `OLLAMA_MODEL` | `llama3.1:8b` | Ollama model to pull/use |
| `HF_TOKEN` | `""` | HuggingFace token |
| `HF_SPACE_URL` | `""` | HF Space with OpenAI-compat `/v1` endpoint |
| `LLM_PROVIDER` | `gemini` | Active provider: `gemini` \| `ollama` \| `hf` |
| `SUPABASE_URL` | `""` | Supabase project URL |
| `SUPABASE_KEY` | `""` | Supabase anon key |

**.env template**
```env
GEMINI_API_KEY=your_google_ai_studio_key
LLM_PROVIDER=gemini

SCADS_API_KEY=your_scads_key
SCADS_MODEL=google/gemma-4-31B-it

SUPABASE_URL=https://your-project.supabase.co
SUPABASE_KEY=your_anon_key
```

---

### 4.2 API Endpoints

#### `POST /api/upload`
Upload a CSV file. Returns a `dataset_id` UUID used in all subsequent calls.

**Request:** `multipart/form-data` with field `file` (`.csv` only)

**Response:**
```json
{
  "dataset_id": "uuid-v4",
  "message": "Uploaded 'file.csv' — 500 rows, 9 columns.",
  "columns": ["Age Group", "Device", ...],
  "rows": 500
}
```
- Tries UTF-8 first, falls back to latin-1
- Stores DataFrame in-memory (`_store` dict keyed by `dataset_id`)
- Persists up to 500 rows to Supabase asynchronously (silent on failure)

---

#### `GET /api/summary/{dataset_id}`
Returns statistical summary for dashboard charts.

---

#### `POST /api/story/basic`
Single-prompt story using the configured LLM provider (Gemini / Ollama / HF).

**Request:**
```json
{ "dataset_id": "uuid", "prompt_style": "simple" }
```

`prompt_style` options:
- `"simple"` — 3-paragraph narrative with key findings and one recommendation
- `"scads"` — full 7-role chain-of-thought prompt (same as SCADS endpoints but via local LLM)

---

#### `POST /api/story/scads`
Multi-role story using the SCADS `gemma-4-31B-it` model directly via the OpenAI-compatible API.

Uses a **compact stats summary** (up to 14 columns, value counts or mean/min/max).

**Request:** `{ "dataset_id": "uuid" }`

---

#### `POST /api/story/scads/basic`
Same SCADS pipeline but with a **richer stats payload**:
- All columns (no 14-col cap)
- Top-3 value counts per categorical column, median for numerics
- First 5 rows of the dataset as a formatted table

**Request:** `{ "dataset_id": "uuid" }`

---

#### `POST /api/agentic/generate-story`
Full LangGraph ReAct pipeline. Returns story + quality score + agent trace.

**Request:** `{ "dataset_id": "uuid" }`

**Response:**
```json
{
  "story": "...",
  "quality_score": 8.5,
  "iterations": 2,
  "agent_trace": [
    {
      "agent": "Data Analysis Agent",
      "step": 2,
      "status": "completed",
      "output_preview": "KEY FINDINGS...",
      "duration_ms": 1240
    },
    ...
  ],
  "metadata": {
    "model": "llama3.1:8b",
    "max_iterations": 3,
    "threshold": 8.0,
    "agents_run": 5,
    "dataset_format": "survey"
  }
}
```

---

#### `GET /api/health`
```json
{ "status": "ok", "version": "2.0.0", "architecture": "ReAct Multi-Agent LangGraph" }
```

---

### 4.3 LLM Client Factory

`backend/app/agents/llm_client.py` — provider-agnostic factory. All agents call `get_llm()` and `invoke_llm()` without knowing which backend is active.

```
LLM_PROVIDER=gemini  →  ChatGoogleGenerativeAI (langchain-google-genai)
LLM_PROVIDER=ollama  →  OllamaLLM (langchain-ollama)
LLM_PROVIDER=hf      →  ChatOpenAI pointing at HF_SPACE_URL/v1
                         (falls back to Gemini on failure)
```

`invoke_llm()` normalises both `AIMessage` objects and plain strings to `str`.

**Note:** The SCADS endpoints bypass `llm_client.py` entirely — they call the `openai` SDK directly against `SCADS_BASE_URL`.

---

### 4.4 Agentic Pipeline (LangGraph)

#### State — `StoryState` TypedDict

| Field | Type | Set by |
|-------|------|--------|
| `raw_stats` | `dict` | orchestrator (input) |
| `analysis` | `str` | `data_analysis_agent` |
| `draft` | `str` | `story_drafter_agent` |
| `moderated_draft` | `str` | `emotional_moderator_agent` |
| `quality_score` | `float` | `fact_checker_agent` |
| `quality_feedback` | `str` | `fact_checker_agent` |
| `final_story` | `str` | `refiner_agent` / `_finalise` |
| `iteration` | `int` | `refiner_agent` |
| `agent_trace` | `list[dict]` | every agent (appended) |

#### Graph Topology

```
data_analysis
     ↓
story_drafter
     ↓
emotional_moderator ←──────────────┐
     ↓                             │
fact_checker                       │
     ↓                             │
  score ≤ 8.0 AND iter < 3? → refiner
  else ↓
finalise → END
```

#### Agent Responsibilities

**Data Analysis Agent (Step 2)**
- Temperature: 0.3 (factual)
- Produces structured analysis: KEY FINDINGS / NOTABLE PATTERNS / SEGMENTS OF CONCERN / STANDOUT POSITIVE
- Max 280 words

**Story Drafter Agent (Step 4)**
- Temperature: 0.8 (creative)
- Writes exactly 4 paragraphs: scene-setting → patterns → contrast → recommendation
- Uses specific numbers from the analysis

**Emotional Moderator Agent (Step 5)**
- Temperature: 0.5
- Rewrites to replace blame language with curiosity framing
- Preserves all facts and numbers, only changes tone

**Fact Checker & Quality Evaluator (Step 6)**
- Temperature: 0.2 (deterministic scoring)
- Scores 0–10 across 5 dimensions (2 pts each):
  1. Factual accuracy
  2. Narrative quality
  3. Emotional balance
  4. Actionability
  5. Completeness
- Parses `SCORE: X` and `FEEDBACK: ...` from response with regex fallback

**Refiner Agent (Step 7)**
- Temperature: 0.6
- Triggered only when score ≤ 8.0 AND iteration < 3
- Addresses every point in the reviewer feedback
- Increments iteration counter; refined story re-enters emotional moderator

#### Stats Extraction

The orchestrator auto-detects dataset format:

| Format | Detection | Extractor |
|--------|-----------|-----------|
| Numeric | `total_screen_time_hours` column present | `_extract_stats()` — averages, percentages |
| Survey | Standard category columns (Age Group, Device…) | `_extract_stats()` — value counts, top values |
| LLM instruction | `instruction` + `response` columns | `_extract_llm_stats()` — regex parsing |

---

### 4.5 SCADS AI Endpoints

Both endpoints use the **same 7-role prompt** internally simulated by the model:

```
Data Analyst → Insight Extractor → Narrative Planner →
Story Writer → Editor → Fact Checker → Tone Controller
```

Prompt rules enforced:
- No placeholders like `[Your Name]`
- No "this data shows" phrasing
- No external tool/app assumptions
- 300–400 words target length
- Vivid but simple language

**Difference between the two endpoints:**

| | `/api/story/scads` | `/api/story/scads/basic` |
|--|--|--|
| Columns | Up to 14 | All columns |
| Stats | `most_common` or `mean/min/max` | Top-3 values + median + sample rows |
| Sample rows | No | First 5 rows as table |
| DB save type | `"scads"` | `"scads_basic"` |

---

### 4.6 Database (Supabase)

`backend/app/database.py` — all operations are **silent no-ops** if Supabase is not configured or credentials contain `"your-project"`.

**Tables used:**

`generated_stories`
| Column | Type |
|--------|------|
| `dataset_id` | text |
| `story_type` | text (`basic_simple`, `basic_scads`, `scads`, `scads_basic`, `agentic`) |
| `story` | text |
| `quality_score` | float |

`screen_time_data`
| Column | Type |
|--------|------|
| `dataset_id` | text |
| `...` | all CSV columns (up to 500 rows) |

---

## 5. Frontend

React 18 + TypeScript + Vite. Styled with Tailwind CSS v4. Charts via Recharts.

### 5.1 Story Tabs

The `StoriesSection` component exposes five tabs:

| Tab | Mode | Backend call |
|-----|------|-------------|
| Human Written | PDF upload + text extract | None (client-side PDF.js) |
| AI Basic | Single-prompt via LLM provider | `POST /api/story/basic` |
| SCADS AI | SCADS gemma compact stats | `POST /api/story/scads` |
| SCADS Basic | SCADS gemma richer stats | `POST /api/story/scads/basic` |
| AI Agentic | Full LangGraph pipeline | `POST /api/agentic/generate-story` |
| Compare | Side-by-side human vs AI | None (uses existing results) |

All story tabs support:
- Chart screenshots embedded between paragraphs (via `useChartCapture` + `html2canvas`)
- Download as PDF (jsPDF)
- Regenerate button
- Demo mode (shows mock data without backend)

The **AI Agentic** tab additionally shows:
- Quality score badge (`X/10`)
- Full agent pipeline trace with per-step duration

### 5.2 API Layer

`frontend/src/lib/api.ts` — all calls use Axios with a 120s timeout.

```typescript
uploadCSV(file)                           → POST /api/upload
fetchSummary(datasetId)                   → GET  /api/summary/:id
generateBasicStory(datasetId, promptStyle)→ POST /api/story/basic
generateScadsStory(datasetId)             → POST /api/story/scads
generateScadsBasicStory(datasetId)        → POST /api/story/scads/basic
generateAgenticStory(datasetId)           → POST /api/agentic/generate-story
```

Base URL resolution:
- Dev: Vite proxy `/api` → `localhost:8000`
- Prod: `VITE_API_URL` env var + `/api`

---

## 6. LLM Providers

| Provider | When active | Model | Notes |
|----------|-------------|-------|-------|
| Gemini | `LLM_PROVIDER=gemini` (default) | `gemini-2.5-flash-lite-preview-06-17` | Requires `GEMINI_API_KEY` |
| SCADS | Always (own endpoints) | `google/gemma-4-31B-it` | OpenAI-compat API, `openai` SDK |
| Ollama | `LLM_PROVIDER=ollama` | `llama3.1:8b` | Must run locally on port 11434 |
| HuggingFace | `LLM_PROVIDER=hf` + `HF_SPACE_URL` set | Any TGI/vLLM Space | Falls back to Gemini on error |

SCADS endpoints **always** use SCADS regardless of `LLM_PROVIDER`.
The agentic pipeline and basic story use whichever provider `LLM_PROVIDER` points to.

---

## 7. Data Formats Supported

The system auto-detects and handles three CSV formats:

**Format A — Numeric (productivity-focused)**
```
user_id, total_screen_time_hours, productive_time_hours,
productivity_score, attention_span_minutes, sleep_hours,
mood, primary_device
```

**Format B — Survey / Categorical**
```
Age Group, Gender, Education Level, Occupation,
Average Screen Time, Device, Screen Activity,
App Category, Screen Time Period
```

**Format C — LLM Instruction/Response**
```
instruction, response
```
Parsed with regex to extract device, occupation, productivity level, attention span.

---

## 8. Running Locally

### Backend

```bash
cd backend
pip install -r requirements.txt

# Set up environment
cp .env.example .env
# Edit .env with your GEMINI_API_KEY (minimum required)

# Start server
uvicorn app.main:app --reload --port 8000
```

API docs available at: `http://localhost:8000/docs`

### Frontend

```bash
cd frontend
npm install
npm run dev
```

App runs at: `http://localhost:5173`

### Optional: Local Ollama

```bash
# Install Ollama from https://ollama.com
ollama pull llama3.1:8b
ollama serve

# In .env:
# LLM_PROVIDER=ollama
```

---

## 9. Dependencies

### Backend (`requirements.txt`)

| Package | Version | Purpose |
|---------|---------|---------|
| `fastapi` | 0.115.5 | Web framework |
| `uvicorn[standard]` | 0.32.1 | ASGI server |
| `python-multipart` | 0.0.12 | File upload parsing |
| `pandas` | 2.2.3 | CSV parsing & stats |
| `supabase` | 2.10.0 | Optional DB client |
| `python-dotenv` | 1.0.1 | `.env` loading |
| `langchain` | 0.3.13 | LLM abstraction layer |
| `langchain-ollama` | 0.2.3 | Ollama integration |
| `langchain-google-genai` | 2.1.4 | Gemini integration |
| `langgraph` | 0.2.60 | Agent graph orchestration |
| `httpx` | 0.28.1 | Async HTTP client |
| `pydantic` | 2.10.3 | Request/response validation |
| `openai` | 1.59.3 | SCADS API client |

### Frontend (key packages)

| Package | Purpose |
|---------|---------|
| `react` + `react-dom` | UI framework |
| `vite` | Build tool |
| `axios` | HTTP client |
| `recharts` | Data visualisation |
| `@radix-ui/*` | Headless UI components (Tabs, Dialog…) |
| `tailwindcss` | Utility CSS |
| `lucide-react` | Icons |
| `jspdf` + `html2canvas` | PDF export |
| `pdfjs-dist` | PDF text extraction (human story upload) |
| `@reduxjs/toolkit` | State management |
| `langchain` | (via backend only) |
