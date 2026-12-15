# StoryMind — Development Documentation

Complete guide for setting up, running, extending, and contributing to StoryMind.

---

## 📋 Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [Prerequisites](#prerequisites)
3. [Local Setup](#local-setup)
4. [Environment Variables](#environment-variables)
5. [Backend](#backend)
6. [Frontend](#frontend)
7. [API Reference](#api-reference)
8. [Agent Pipeline](#agent-pipeline)
9. [Streaming SSE](#streaming-sse)
10. [Dynamic Dashboard](#dynamic-dashboard)
11. [Testing](#testing)
12. [Deployment](#deployment)
13. [Troubleshooting](#troubleshooting)
14. [Contributing](#contributing)

---

## 🏛️ Architecture Overview

```
Browser (React + Vite)
        │
        │  REST / SSE
        ▼
FastAPI Backend (Python 3.11)
        │
        ├── /api/upload              → CSV ingestion (pandas)
        ├── /api/summary             → Screen-time stats
        ├── /api/dynamic-summary     → Auto-detect stats for any CSV
        ├── /api/story/stream/*      → SSE token streaming (Gemini)
        ├── /api/story/scads/*       → Non-streaming story (Gemini)
        └── /api/agentic/*           → LangGraph multi-agent pipeline
                    │
                    ▼
           Google Gemini 3.5 Flash
           (via google-genai SDK v2)
                    │
                    ▼
           Supabase (optional)
           Story + dataset storage
```

### Request Flow — Story Generation

```
1. User uploads CSV          → POST /api/upload          → returns dataset_id
2. Frontend fetches stats    → GET  /api/dynamic-summary  → returns charts data
3. User clicks Generate      → POST /api/story/stream/llm → SSE stream opens
4. Backend animates agents   → emits {type:"agent"} events every 300ms
5. Backend calls Gemini      → streams tokens
6. Each token emitted        → {type:"token", text:"..."} → appended to UI
7. Stream completes          → {type:"done", story:"..."}
8. Story saved to Supabase   → (if configured)
```

---

## ✅ Prerequisites

| Tool | Version | Install |
|------|---------|---------|
| Node.js | 18+ | [nodejs.org](https://nodejs.org) |
| Python | 3.11+ | [python.org](https://python.org) |
| Git | Any | [git-scm.com](https://git-scm.com) |
| Gemini API Key | — | [aistudio.google.com/app/apikey](https://aistudio.google.com/app/apikey) |

---

## 🚀 Local Setup

### 1. Clone the repo

```bash
git clone https://github.com/manikantasaiteja/Ai-powered-Data-Storytelling-.git
cd Ai-powered-Data-Storytelling-
```

### 2. Backend setup

```bash
cd backend

# Create virtual environment
python -m venv venv

# Activate
venv\Scripts\activate        # Windows
source venv/bin/activate     # Mac / Linux

# Install dependencies
pip install -r requirements.txt

# Create .env from example
copy .env.example .env       # Windows
cp .env.example .env         # Mac / Linux

# Edit .env — add your GEMINI_API_KEY (required)
```

### 3. Frontend setup

```bash
cd frontend
npm install
```

### 4. Start both servers

**Terminal 1 — Backend:**
```bash
cd backend
uvicorn app.main:app --reload --port 8000
# → http://localhost:8000
# → http://localhost:8000/docs  (Swagger UI)
```

**Terminal 2 — Frontend:**
```bash
cd frontend
npm run dev
# → http://localhost:5173
```

### 5. Open the app

Go to **http://localhost:5173** and upload `data/screen_time_data.csv` to test.

> **Demo Mode**: The app automatically switches to demo mode if the backend is unreachable, showing mock data so the UI can be developed without a running backend.

---

## 🔑 Environment Variables

### Backend (`backend/.env`)

```env
# ── Required ──────────────────────────────────────────
GEMINI_API_KEY=your-gemini-api-key-here
LLM_PROVIDER=gemini

# ── Optional (defaults shown) ─────────────────────────
GEMINI_MODEL=gemini-3.5-flash-lite

# ── Supabase (optional — app works without it) ────────
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_KEY=your-anon-key

# ── Ollama (local LLM fallback) ───────────────────────
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=llama3.1:8b
```

### Frontend (`frontend/.env.development`)

```env
# Leave empty to use Vite proxy → localhost:8000
# VITE_API_URL=
```

### Frontend (`frontend/.env.production`)

```env
VITE_API_URL=https://api.saiteja.cloud
```

---

## 🐍 Backend

### Project Structure

```
backend/
├── app/
│   ├── main.py              ← FastAPI app, CORS, router registration
│   ├── config.py            ← All env vars loaded here
│   ├── database.py          ← Supabase helper (no-op if not configured)
│   │
│   ├── agents/              ← LangGraph multi-agent pipeline
│   │   ├── state.py         ← StoryState TypedDict
│   │   ├── llm_client.py    ← LLM factory (Gemini / Ollama / HF)
│   │   ├── orchestrator.py  ← LangGraph graph builder + run_pipeline()
│   │   ├── data_analysis_agent.py
│   │   ├── story_drafter_agent.py
│   │   ├── emotional_moderator_agent.py
│   │   ├── fact_checker_agent.py
│   │   └── refiner_agent.py
│   │
│   └── routers/
│       ├── upload.py         ← POST /api/upload
│       ├── summary.py        ← GET  /api/summary/{id}  (screen-time specific)
│       ├── dynamic_summary.py← GET  /api/dynamic-summary/{id} (any CSV)
│       ├── story.py          ← POST /api/story/basic
│       ├── scads.py          ← POST /api/story/scads, /api/story/scads/basic
│       ├── stream.py         ← POST /api/story/stream/agentic, /llm (SSE)
│       └── agentic.py        ← POST /api/agentic/generate-story
│
├── requirements.txt
├── .env.example
├── .python-version          ← Pins Python 3.11.9 for Render
├── runtime.txt              ← Same (Render/Heroku compatibility)
└── Procfile                 ← Start command for Render
```

### Adding a New API Endpoint

1. Create a new file in `backend/app/routers/`
2. Define an `APIRouter` and your route
3. Register it in `backend/app/main.py`:

```python
# In main.py
from app.routers import your_new_router

app.include_router(your_new_router.router, prefix="/api", tags=["Your Tag"])
```

### Adding a New Agent

1. Create `backend/app/agents/your_agent.py`
2. Follow the pattern — accept `StoryState`, return updated `StoryState`
3. Add it to the graph in `orchestrator.py`

```python
# Pattern for a new agent
def your_agent(state: StoryState) -> StoryState:
    start = time.time()
    # ... call LLM, process output ...
    duration = int((time.time() - start) * 1000)
    trace = {
        "agent": "Your Agent Name",
        "status": "completed",
        "output_preview": result[:220],
        "duration_ms": duration,
    }
    return {
        **state,
        "your_field": result,
        "agent_trace": state.get("agent_trace", []) + [trace],
    }
```

### Switching LLM Provider

Set `LLM_PROVIDER` in `.env`:

| Value | Provider | Requires |
|-------|----------|---------|
| `gemini` | Google Gemini (default) | `GEMINI_API_KEY` |
| `ollama` | Local Ollama | Ollama running on `OLLAMA_BASE_URL` |
| `hf` | HuggingFace Space | `HF_SPACE_URL` + `HF_TOKEN` |

---

## ⚛️ Frontend

### Project Structure

```
frontend/
├── src/
│   ├── main.tsx             ← React entry point
│   ├── App.tsx              ← Root component, routing between tabs
│   ├── index.css            ← CSS variables, global styles, animations
│   │
│   ├── components/
│   │   ├── ui/              ← Primitive UI components
│   │   │   ├── button.tsx
│   │   │   ├── badge.tsx
│   │   │   ├── card.tsx
│   │   │   └── tabs.tsx
│   │   ├── StatCard.tsx     ← Dashboard stat card
│   │   ├── Charts.tsx       ← Demo screen-time charts (Recharts)
│   │   ├── DynamicCharts.tsx← Auto-generated charts for any CSV
│   │   ├── StoriesSection.tsx ← Full streaming story UI
│   │   ├── AgentTrace.tsx   ← Agent pipeline trace display
│   │   ├── UploadSection.tsx← CSV drag-and-drop upload
│   │   └── PdfUploader.tsx  ← PDF text extraction (pdfjs-dist)
│   │
│   ├── hooks/
│   │   ├── useTheme.ts      ← Dark/light toggle with localStorage
│   │   ├── useWindowSize.ts ← Responsive width detection
│   │   └── useChartCapture.ts ← html2canvas chart screenshot
│   │
│   └── lib/
│       ├── api.ts           ← All API calls + SSE streaming
│       ├── chartContext.tsx ← Context for sharing chart captures
│       ├── downloadPdf.ts   ← jsPDF story export
│       ├── mockData.ts      ← Demo mode mock data
│       └── utils.ts         ← cn() (clsx + tailwind-merge)
│
├── vercel.json              ← SPA routing rewrite rule
├── vite.config.ts           ← Vite config + API proxy
├── tsconfig.app.json        ← TypeScript config (TS6 + @types/web)
└── package.json
```

### Key Design Decisions

**TypeScript 6 + DOM types**
TypeScript 6 removed `lib.dom.d.ts`. We use `@types/web` package instead:
```json
// tsconfig.app.json
{
  "lib": ["ES2023"],
  "types": ["vite/client", "web"]
}
```

**API URL strategy**
```ts
// api.ts — works in both dev and production
const BASE = import.meta.env.VITE_API_URL
  ? `${import.meta.env.VITE_API_URL}/api`
  : '/api'   // dev: Vite proxies /api → localhost:8000
```

**SSE Streaming**
```ts
// Reading SSE from a POST endpoint
const res = await fetch(`${BASE}/story/stream/llm`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ dataset_id }),
})
const reader = res.body.getReader()
// ... read chunks, parse "data: {...}\n\n" lines
```

### Adding a New Page / Tab

1. Add the tab ID to the `Tab` type in `App.tsx`
2. Add a nav button in the header nav array
3. Add a `{tab === 'your-tab' && (...)}` block in `<main>`

### Running TypeScript Check

```bash
cd frontend
npm run build        # full build check
npx tsc --noEmit     # type-check only
```

### Running ESLint

```bash
cd frontend
npm run lint
```

---

## 📡 API Reference

### Upload CSV
```
POST /api/upload
Content-Type: multipart/form-data

Body: file (CSV)

Response:
{
  "dataset_id": "uuid",
  "message": "Uploaded 'file.csv' — 200 rows, 9 columns.",
  "columns": ["Age Group", "Device", ...],
  "rows": 200
}
```

### Dynamic Summary (any CSV)
```
GET /api/dynamic-summary/{dataset_id}

Response:
{
  "total_rows": 200,
  "columns": ["col1", "col2", ...],
  "stat_cards": [
    {"label": "Total Records", "value": "200"},
    {"label": "Age Group", "value": "18-24", "sub": "106 records"}
  ],
  "charts": [
    {
      "id": "cat_Age Group",
      "title": "Age Group",
      "type": "bar",
      "data": [{"name": "18-24", "count": 106}, ...],
      "x_key": "name",
      "y_key": "count"
    }
  ]
}
```

### Stream Story (SSE)
```
POST /api/story/stream/agentic
POST /api/story/stream/llm
Content-Type: application/json

Body: { "dataset_id": "uuid" }

SSE Events:
data: {"type": "agent",  "agent": "Data Analyst", "step": 1, "total": 7}
data: {"type": "token",  "text": "Among 200 "}
data: {"type": "token",  "text": "respondents..."}
data: {"type": "done",   "story": "full story text"}
data: {"type": "error",  "message": "error details"}
```

### Health Check
```
GET /api/health

Response:
{
  "status": "ok",
  "version": "2.0.0",
  "architecture": "ReAct Multi-Agent LangGraph"
}
```

---

## 🤖 Agent Pipeline

### LangGraph Graph

```
data_analysis → story_drafter → emotional_moderator → fact_checker
                                        ↑                   ↓
                                     refiner ←─ (score < 8) ┘
                                                             ↓
                                                        finalise → END
```

### StoryState

```python
class StoryState(TypedDict):
    raw_stats:        dict        # From CSV stats extractor
    analysis:         str         # Data Analysis Agent output
    draft:            str         # Story Drafter output
    moderated_draft:  str         # Emotional Moderator output
    quality_score:    float       # Fact Checker score (0–10)
    quality_feedback: str         # Fact Checker feedback
    final_story:      str         # Final refined story
    iteration:        int         # Refiner loop counter (max 3)
    agent_trace:      list[dict]  # UI pipeline trace
```

### Quality Threshold

- If `quality_score < 8.0` and `iteration < 3` → loops back through refiner
- If `quality_score >= 8.0` → finalises and returns

---

## 📡 Streaming SSE

### Backend (FastAPI)

```python
from fastapi.responses import StreamingResponse
import json, asyncio

async def _stream_story(dataset_id: str):
    def sse(obj): return f"data: {json.dumps(obj)}\n\n"

    # Emit agent steps
    for i, agent in enumerate(AGENTS):
        yield sse({"type": "agent", "agent": agent, "step": i+1})
        await asyncio.sleep(0.3)

    # Stream Gemini tokens
    from google import genai
    client = genai.Client(api_key=GEMINI_API_KEY)
    for chunk in client.models.generate_content_stream(...):
        token = chunk.text or ""
        if token:
            yield sse({"type": "token", "text": token})
            await asyncio.sleep(0)   # yield to event loop

    yield sse({"type": "done", "story": full_story})

@router.post("/story/stream/llm")
async def stream_llm(req: StreamRequest):
    return StreamingResponse(
        _stream_story(req.dataset_id),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )
```

### Frontend (React)

```ts
async function streamStory(endpoint, datasetId, onEvent) {
  const res = await fetch(`${BASE}/story/stream/${endpoint}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ dataset_id: datasetId }),
  })
  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    const lines = buffer.split('\n\n')
    buffer = lines.pop() ?? ''
    for (const line of lines) {
      if (!line.trim().startsWith('data:')) continue
      const event = JSON.parse(line.trim().slice(5))
      onEvent(event)
      if (event.type === 'done' || event.type === 'error') return
    }
  }
}
```

---

## 📊 Dynamic Dashboard

### How Column Detection Works

```python
for col in df.columns:
    series = df[col].dropna()
    nunique = series.nunique()
    dtype = str(series.dtype)

    if dtype in ("int64", "float64"):
        # → histogram bar chart
    elif nunique <= 20:
        if nunique <= 6:
            # → pie/donut chart
        else:
            # → bar chart
    else:
        # → skip (high-cardinality text)
```

### Adding Support for a New Column Type

Edit `backend/app/routers/dynamic_summary.py` — add detection logic in the `for col in df.columns` loop.

---

## 🧪 Testing

### Manual Testing Checklist

```
[ ] Upload data/screen_time_data.csv → dashboard shows charts
[ ] Upload a different CSV → dynamic dashboard adapts
[ ] Generate Agentic AI story → all 7 agents animate → story streams
[ ] Generate LLM Generator story → same flow
[ ] Upload PDF → human story displayed
[ ] Compare tab → shows side by side
[ ] Download PDF → styled PDF exported
[ ] Toggle dark/light mode → all colors switch
[ ] Resize to mobile → no horizontal overflow
[ ] No backend → app shows Demo Mode banner
```

### Backend Smoke Test

```bash
# Health check
curl http://localhost:8000/api/health

# Upload CSV
curl -X POST http://localhost:8000/api/upload \
  -F "file=@data/screen_time_data.csv"

# Dynamic summary (use dataset_id from upload response)
curl http://localhost:8000/api/dynamic-summary/{dataset_id}
```

---

## 🚀 Deployment

### Frontend — Vercel

```
Root Directory:   frontend
Framework:        Vite
Build Command:    npm run build
Output Directory: dist
Environment:      VITE_API_URL = https://api.saiteja.cloud
```

`vercel.json` handles SPA routing:
```json
{ "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }
```

### Backend — Render

```
Root Directory:   backend
Build Command:    pip install -r requirements.txt
Start Command:    uvicorn app.main:app --host 0.0.0.0 --port $PORT
Python Version:   3.11.9  (via .python-version)
Environment:      GEMINI_API_KEY, GEMINI_MODEL, LLM_PROVIDER
```

> ⚠️ **Free tier sleeps after 15 min of inactivity.** Use [UptimeRobot](https://uptimerobot.com) to ping `/api/health` every 5 minutes to keep it awake.

### DNS (Hostinger)

| Type | Name | Target |
|------|------|--------|
| `CNAME` | `ai` | Vercel CNAME |
| `CNAME` | `api` | `ai-powered-data-storytelling.onrender.com` |

---

## 🔧 Troubleshooting

| Problem | Cause | Fix |
|---------|-------|-----|
| `502 Bad Gateway` on live site | Render free tier sleeping | Visit `/api/health` to wake it, wait 30s |
| `ModuleNotFoundError: google.generativeai` | Old SDK, wrong Python env | Use `from google import genai` (new SDK) |
| `404 NOT_FOUND` for Gemini model | Model name changed | Check current model at [AI Studio](https://aistudio.google.com) |
| `httpx conflict` in requirements | supabase vs google-genai version clash | Remove pinned httpx version, let pip resolve |
| `pydantic-core build failed` on Render | Python 3.14 too new | Pin to Python 3.11 via `.python-version` |
| TypeScript `lib.dom.d.ts not found` | TS6 removed DOM lib | Use `@types/web` in `tsconfig.app.json` |
| Charts not visible on mobile | Fixed heights overflow | Use `useWindowSize` hook for responsive heights |
| Demo mode on live site | Backend unreachable | Check `VITE_API_URL` env var in Vercel |

---

## 🤝 Contributing

1. Fork the repo
2. Create a branch: `git checkout -b feat/your-feature`
3. Make changes and test locally
4. Run checks:
   ```bash
   cd frontend && npm run build   # TypeScript + Vite
   cd backend  && python -m py_compile app/main.py
   ```
5. Commit: `git commit -m "feat: your feature description"`
6. Push and open a Pull Request

---

*StoryMind Development Docs — maintained by [Manikanta Saiteja](https://saiteja.cloud)*
