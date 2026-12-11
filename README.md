# ✦ StoryMind — AI-Powered Data Storytelling

> **Live at → [ai.saiteja.cloud](https://ai.saiteja.cloud)**

Transform raw screen time CSV data into real-time AI-generated narratives using **Gemini 3.5 Flash** and a **7-role multi-agent pipeline** with live token streaming.

---

## 🌐 Live Demo

| | URL |
|---|---|
| **Frontend** | https://ai.saiteja.cloud |
| **Backend API** | https://ai-powered-data-storytelling.onrender.com |
| **Health Check** | https://ai-powered-data-storytelling.onrender.com/api/health |

---

## 🏗️ Project Structure

```
├── frontend/               # React + Vite + TypeScript + Tailwind + Recharts
│   ├── src/
│   │   ├── components/     # UI components (Charts, StoriesSection, etc.)
│   │   ├── lib/            # API client, streaming, utils
│   │   └── hooks/          # useTheme, useChartCapture
│   └── vercel.json         # Vercel deployment config
│
├── backend/                # Python + FastAPI + LangGraph
│   └── app/
│       ├── agents/         # 5-agent LangGraph pipeline
│       ├── routers/        # API endpoints + SSE streaming
│       ├── config.py       # Environment config
│       ├── database.py     # Supabase (optional)
│       └── main.py         # FastAPI app entry point
│
├── data/
│   └── screen_time_data.csv   # Sample dataset (200 rows)
└── docs/
```

---

## 🤖 AI Pipeline

### Streaming Story Generation (Real-time SSE)

```
Upload CSV → Stats Extraction → 7-Role Gemini Pipeline → Token Streaming → UI
```

### 7-Role Prompt Pipeline

| # | Role | Job |
|---|------|-----|
| 1 | **Data Analyst** | Identify patterns and trends |
| 2 | **Insight Extractor** | Extract top 3–4 key insights |
| 3 | **Narrative Planner** | Plan story structure |
| 4 | **Story Writer** | Write 4 engaging paragraphs |
| 5 | **Editor** | Improve clarity and flow |
| 6 | **Fact Checker** | Verify every statistic |
| 7 | **Tone Controller** | Warm, human, optimistic tone |

### Story Modes

| Tab | Description |
|-----|-------------|
| **Human Written** | Upload a PDF — text extracted and shown for comparison |
| **Agentic AI** | Compact stats → Gemini 3.5 Flash → live streaming |
| **LLM Generator** | Rich stats (all columns + sample rows) → Gemini 3.5 Flash → live streaming |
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
Go to **http://localhost:5173** — upload `data/screen_time_data.csv` and explore.

> The app starts in **Demo Mode** automatically if the backend is unreachable.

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
| `GET` | `/api/summary/{dataset_id}` | Get dataset statistics |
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
| **AI Model** | Google Gemini 3.5 Flash (`google-genai` SDK) |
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

## 📊 Sample Dataset

The repo includes `data/screen_time_data.csv` — 200 survey responses with:

- Age Group, Gender, Education Level, Occupation
- Average Screen Time, Device, App Category
- Screen Activity (Entertainment vs Academic/Work)
- Screen Time Period (Morning / Afternoon / Evening / Late Night)

---

*Built with ❤️ by [Manikanta Saiteja](https://saiteja.cloud)*
