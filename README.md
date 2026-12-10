# ✦ AI-Powered Data Storytelling — Screen Time & Productivity

A full-stack web application that transforms raw screen time CSV data into
AI-generated narratives using a **Multi-Agent LangGraph pipeline**.

---

## 🏗️ Project Structure

```
├── frontend/          # React + Vite + TypeScript + Tailwind + Recharts
├── backend/           # Python + FastAPI + LangGraph
│   └── app/
│       ├── agents/    # Multi-agent pipeline (5 agents)
│       ├── routers/   # API endpoints
│       ├── config.py
│       ├── database.py
│       └── main.py
├── data/
│   └── screen_time_data.csv   # Sample dataset
└── docs/
```

---

## 🤖 Multi-Agent Pipeline

```
CSV Upload → Data Analysis → Story Drafter → Emotional Moderator
                                                       ↓
                                              Fact Checker & Quality Evaluator
                                                       ↓ (score ≤ 8, max 3x)
                                                   Refiner Agent
                                                       ↓
                                                 Final Story
```

| Agent | Role |
|-------|------|
| Data Analysis Agent | Extracts patterns and insights from stats |
| Story Drafter Agent | Writes a 4-paragraph narrative |
| Emotional Moderator | Ensures empathetic, constructive tone |
| Fact Checker & Quality Evaluator | Scores quality 0–10, provides feedback |
| Refiner Agent | Improves story if score ≤ 8 (max 3 iterations) |

---

## ⚡ Quick Start

### Prerequisites
- Node.js 18+
- Python 3.11+
- [Ollama](https://ollama.com) running locally with `llama3.1:8b`
- Supabase project (optional — app works without it)

### 1. Pull the LLM model
```bash
ollama pull llama3.1:8b
```

### 2. Backend setup
```bash
cd backend
python -m venv venv
venv\Scripts\activate          # Windows
pip install -r requirements.txt

# Copy and fill in your credentials
copy .env.example .env

uvicorn app.main:app --reload
# → http://localhost:8000
```

### 3. Frontend setup
```bash
cd frontend
npm install
npm run dev
# → http://localhost:5173
```

### 4. Open the app
Navigate to **http://localhost:5173**, upload `data/screen_time_data.csv`, and explore.

---

## 🗄️ Supabase Setup (optional)

Create a table in your Supabase project:

```sql
create table screen_time_data (
  id uuid primary key default gen_random_uuid(),
  dataset_id text,
  user_id text,
  date text,
  total_screen_time_hours float,
  productive_time_hours float,
  social_media_hours float,
  entertainment_hours float,
  communication_hours float,
  attention_span_minutes float,
  focus_sessions int,
  breaks_taken int,
  sleep_hours float,
  productivity_score float,
  mood text,
  primary_device text,
  created_at timestamp default now()
);
```

Then add your credentials to `backend/.env`.

---

## 🔑 Environment Variables

| Variable | Description |
|----------|-------------|
| `SUPABASE_URL` | Your Supabase project URL |
| `SUPABASE_KEY` | Supabase anon/public key |
| `OLLAMA_BASE_URL` | Ollama server URL (default: `http://localhost:11434`) |
| `OLLAMA_MODEL` | Model to use (default: `llama3.1:8b`) |

---

## 📡 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/upload` | Upload CSV file |
| GET | `/api/summary/{dataset_id}` | Get dataset statistics |
| POST | `/api/story/basic` | Generate single-prompt AI story |
| POST | `/api/agentic/generate-story` | Run full multi-agent pipeline |
| GET | `/api/health` | Health check |

---

## 🛠️ Tech Stack

- **Frontend**: React 18, Vite, TypeScript, Tailwind CSS v4, shadcn/ui (Radix UI), Recharts
- **Backend**: FastAPI, Python 3.11+, pandas
- **Database**: Supabase (PostgreSQL)
- **LLM**: Ollama — `llama3.1:8b`
- **Agent Framework**: LangGraph + LangChain
