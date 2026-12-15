# ✦ StoryMind — AI-Powered Data Storytelling

> **Live at → [ai.saiteja.cloud](https://ai.saiteja.cloud)**

Upload **any CSV dataset** and StoryMind automatically generates an interactive dashboard and real-time AI narratives using **Gemini 3.5 Flash** and a **7-role multi-agent pipeline** with live token streaming.

---

## 🌐 Live Demo

| | URL |
|---|---|
| **Frontend** | https://ai.saiteja.cloud |
| **Backend API** | https://ai-powered-data-storytelling.onrender.com |
| **Health Check** | https://ai-powered-data-storytelling.onrender.com/api/health |

---

## ✨ Features

- 📊 **Dynamic Dashboard** — auto-detects columns and renders the right charts for any CSV
- 🤖 **Real-time AI Stories** — token-by-token streaming via Gemini 3.5 Flash
- 🔄 **7-Role Agent Pipeline** — Analyst → Extractor → Planner → Writer → Editor → Fact Checker → Tone Controller
- 📄 **PDF Upload** — extract human-written stories for side-by-side comparison
- 📥 **Download PDF** — export any AI story as a styled PDF
- 🌙 **Dark / Light mode**
- 📱 **Fully responsive** — works on mobile, tablet and desktop

---

## 🏗️ Project Structure

```
├── frontend/                    # React + Vite + TypeScript + Tailwind + Recharts
│   ├── src/
│   │   ├── components/
│   │   │   ├── DynamicCharts.tsx   # Dynamic dashboard for any CSV
│   │   │   ├── Charts.tsx          # Demo screen-time charts
│   │   │   ├── StoriesSection.tsx  # Streaming story UI
│   │   │   ├── StatCard.tsx        # Stat cards
│   │   │   ├── UploadSection.tsx   # CSV upload
│   │   │   └── PdfUploader.tsx     # PDF text extraction
│   │   ├── lib/
│   │   │   ├── api.ts              # API client + streaming
│   │   │   └── chartContext.tsx    # Chart capture context
│   │   └── hooks/
│   │       ├── useTheme.ts
│   │       ├── useWindowSize.ts
│   │       └── useChartCapture.ts
│   └── vercel.json
│
├── backend/                     # Python + FastAPI + LangGraph
│   └── app/
│       ├── agents/              # 5-agent LangGraph pipeline
│       ├── routers/
│       │   ├── upload.py        # CSV ingestion
│       │   ├── summary.py       # Screen-time stats
│       │   ├── dynamic_summary.py  # Dynamic stats for any CSV ← NEW
│       │   ├── stream.py        # SSE streaming endpoints
│       │   └── scads.py         # Non-streaming story endpoints
│       ├── config.py
│       ├── database.py          # Supabase (optional)
│       └── main.py
│
├── data/
│   └── screen_time_data.csv     # Sample dataset (200 rows)
└── docs/
```

---

## 📊 Dynamic Dashboard

When you upload a CSV, the dashboard **automatically adapts** to your data:

| Column Type | Auto-detected as | Chart rendered |
|---|---|---|
| Numeric (int/float) | Histogram bins | Bar chart |
| Categorical ≤ 6 unique | Low cardinality | Pie / donut chart |
| Categorical 7–20 unique | Medium cardinality | Bar chart |
| > 20 unique values | High cardinality text | Skipped |

Stat cards are built automatically from the top columns — numeric columns show averages, categorical columns show the most common value.

**Works with any CSV** — sales data, HR data, survey results, finance, health records, etc.

---

## 🤖 AI Pipeline

### Real-time Streaming (SSE)

```
Upload CSV → Stats Extraction → 7-Role Gemini Prompt → Token Stream → UI
```

### 7-Role Prompt Pipeline

| # | Role | Job |
|---|------|-----|
| 1 | **Data Analyst** | Identify patterns and trends |
| 2 | **Insight Extractor** | Extract top 3–4 key insights |
| 3 | **Narrative Planner** | Plan story structure |
| 4 | **Story Writer** | Write 4 engaging paragraphs |
| 5 | **Editor** | Improve clarity and flow |
| 6 | **Fact Checker** | Verify every statistic against the data |
| 7 | **Tone Controller** | Warm, human, optimistic tone |

### Story Modes

| Tab | Description |
|-----|-------------|
| **Human Written** | Upload a PDF — text extracted and shown for comparison |
| **Agentic AI** | Compact stats → Gemini → live token streaming |
| **LLM Generator** | Rich stats (all columns + sample rows) → Gemini → live streaming |
| **Compare** | Side-by-side human vs AI |

---

## ⚡ Local Development

### Prerequisites
- Node.js 18+
- Python 3.11+
- Gemini API key → [aistudio.google.com/app/apikey](https://aistudio.google.com/app/apikey)

### 1. Backend setup
```bash
cd backend

# Create and activate virtual environment
python -m venv venv
venv\Scripts\activate        # Windows
source venv/bin/activate     # Mac/Linux

# Install dependencies
pip install -r requirements.txt

# Create .env file
copy .env.example .env
# Edit .env and add your GEMINI_API_KEY

# Start backend
uvicorn app.main:app --reload
# → http://localhost:8000
```

### 2. Frontend setup
```bash
cd frontend
npm install
npm run dev
# → http://localhost:5173
```

### 3. Open the app
Go to **http://localhost:5173** → upload any CSV → explore the auto-generated dashboard and AI stories.

> The app starts in **Demo Mode** automatically if the backend is unreachable, showing sample screen-time data.

---

## 🔑 Environment Variables

### Backend (`backend/.env`)

| Variable | Description | Required |
|----------|-------------|----------|
| `GEMINI_API_KEY` | Google Gemini API key | ✅ Yes |
| `GEMINI_MODEL` | Model name (default: `gemini-3.5-flash-lite`) | No |
| `LLM_PROVIDER` | LLM provider: `gemini` | No |
| `SUPABASE_URL` | Supabase project URL | No |
| `SUPABASE_KEY` | Supabase anon key | No |

### Frontend (`frontend/.env.production`)

| Variable | Description |
|----------|-------------|
| `VITE_API_URL` | Backend URL (e.g. `https://api.saiteja.cloud`) |

---

## 📡 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/upload` | Upload CSV file |
| `GET` | `/api/summary/{dataset_id}` | Screen-time specific stats |
| `GET` | `/api/dynamic-summary/{dataset_id}` | **Dynamic stats for any CSV** ← NEW |
| `POST` | `/api/story/stream/agentic` | **SSE** — Agentic AI story (live streaming) |
| `POST` | `/api/story/stream/llm` | **SSE** — LLM Generator story (live streaming) |
| `POST` | `/api/story/scads` | Agentic AI story (non-streaming) |
| `POST` | `/api/story/scads/basic` | LLM Generator story (non-streaming) |
| `GET` | `/api/health` | Health check |

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | React 19, Vite 8, TypeScript 6, Tailwind CSS v4, Recharts |
| **UI Components** | Radix UI, Lucide React |
| **Backend** | FastAPI, Python 3.11, pandas |
| **AI Model** | Google Gemini 3.5 Flash (`google-genai` SDK v2) |
| **Streaming** | Server-Sent Events (SSE) via `sse-starlette` |
| **Agent Framework** | LangGraph + LangChain |
| **Frontend Host** | Vercel → `ai.saiteja.cloud` |
| **Backend Host** | Render |
| **Database** | Supabase (optional) |

---

## 🚀 Deployment

### Frontend — Vercel
```
Root Directory:   frontend
Build Command:    npm run build
Output Directory: dist
Env Var:          VITE_API_URL = https://api.saiteja.cloud
```

### Backend — Render
```
Root Directory:   backend
Build Command:    pip install -r requirements.txt
Start Command:    uvicorn app.main:app --host 0.0.0.0 --port $PORT
Python Version:   3.11.9  (via backend/.python-version)
Env Vars:         GEMINI_API_KEY, GEMINI_MODEL, LLM_PROVIDER
```

---

## 📂 Supported CSV Formats

| Format | Example Columns | Notes |
|--------|----------------|-------|
| Survey / Categorical | Age Group, Device, App Category | Pie + bar charts auto-generated |
| Numeric / Productivity | screen_time_hours, sleep_hours, score | Histograms + averages |
| Sales / Finance | Product, Region, Revenue, Month | Any mix works |
| HR / Employee | Department, Role, Salary, Experience | Any mix works |
| LLM Instruction | instruction, response | Parsed and summarised |

---

## 📊 Sample Dataset

The repo includes `data/screen_time_data.csv` — 200 survey responses with:

- Age Group, Gender, Education Level, Occupation
- Average Screen Time, Device, App Category
- Screen Activity (Entertainment vs Academic/Work)
- Screen Time Period (Morning / Afternoon / Evening / Late Night)

---

## 📐 Design System

Full design system documentation → [`docs/DESIGN_SYSTEM.md`](docs/DESIGN_SYSTEM.md)

| Topic | Details |
|-------|---------|
| **Colors** | CSS variable tokens for dark/light, brand palette, chart colors |
| **Typography** | Inter font, responsive scale (15px→17px), weight guide |
| **Spacing** | Responsive padding, border radius, grid systems |
| **Components** | Button, Card, Badge, Tabs, StatCard, AgentPipeline, StreamingStoryCard |
| **Animations** | 11 keyframe animations — float, shimmer, orbit, slideUp, confetti |
| **Responsive** | Mobile-first breakpoints, chart heights, nav behavior |
| **Themes** | Dark (default) + Light mode via CSS variables |

---

## 🛠️ Development Guide

Full development documentation → [`docs/DEVELOPMENT.md`](docs/DEVELOPMENT.md)

| Topic | Details |
|-------|---------|
| **Architecture** | Request flow, component diagram, data pipeline |
| **Local Setup** | Step-by-step backend + frontend setup |
| **API Reference** | All endpoints with request/response examples |
| **Agent Pipeline** | LangGraph graph, StoryState, quality loop |
| **SSE Streaming** | Backend generator + frontend reader code |
| **Dynamic Dashboard** | Column detection logic, extending it |
| **Deployment** | Vercel + Render + DNS setup |
| **Troubleshooting** | Common errors and fixes |

---

*Built with ❤️ by [Manikanta Saiteja](https://saiteja.cloud)*
