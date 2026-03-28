# ⚡ AgentFlow — AI Agent Orchestration Platform

> Build and run multi-agent AI pipelines. Next.js + Node.js + FastAPI + LangGraph.

---

## Architecture

### 1. System Overview

```
┌─────────────────────────────────────────────────────────────────────────┐
│                            USER (Browser)                               │
└─────────────────────────────┬───────────────────────────────────────────┘
                              │ HTTP / REST
                              ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                  FRONTEND  —  Next.js 14 + TypeScript  :3000            │
│                                                                         │
│   /dashboard    /pipelines    /pipelines/new    /runs/:id               │
│                                                                         │
│   Zustand (auth state)    TanStack Query (data + auto-polling)          │
└─────────────────────────────┬───────────────────────────────────────────┘
                              │ REST API  (Authorization: Bearer <jwt>)
                              ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                BACKEND  —  Node.js + Express  :4000                     │
│                                                                         │
│  POST /api/auth/register    POST /api/auth/login    GET /api/auth/me    │
│  GET  /api/pipelines        POST /api/pipelines     GET /api/runs       │
│  POST /api/runs             GET  /api/runs/:id      GET /api/agents     │
│                                                                         │
│  ┌──────────────────────┐   ┌────────────────────────────────────────┐  │
│  │  JWT Middleware       │   │  triggerAIService(runId, input, cfg)   │  │
│  │  bcrypt passwords     │   │  — async, NOT awaited                  │  │
│  │  PostgreSQL pool      │   │  — returns run immediately to user     │  │
│  └──────────────────────┘   │  — calls FastAPI then saves result     │  │
│                             └────────────────────────────────────────┘  │
└──────┬──────────────────────────────────────┬───────────────────────────┘
       │ SQL queries                          │ HTTP POST /run
       ▼                                      ▼
┌─────────────────┐              ┌─────────────────────────────────────────┐
│   PostgreSQL    │              │      AI SERVICE  —  FastAPI  :8000      │
│   :5432         │◄─────────────│                                         │
│                 │  save output │  POST /run  →  run_pipeline()           │
│  users          │  + steps     │  GET  /agents  →  agent catalog         │
│  pipelines      │              │  GET  /health                           │
│  runs           │              │                                         │
│  (steps JSONB)  │              │  ┌──────────────────────────────────┐   │
└─────────────────┘              │  │      LangGraph Orchestrator      │   │
                                 │  │                                  │   │
┌─────────────────┐              │  │  AgentState {                    │   │
│     Redis       │              │  │    messages[],                   │   │
│     :6379       │◄─────────────│  │    next_agent,                   │   │
│                 │  pub/sub     │  │    steps[],                      │   │
│  Job queue      │  (ready to   │  │    iteration                     │   │
│  (extendable)   │   scale)     │  │  }                               │   │
└─────────────────┘              │  └──────────────────────────────────┘   │
                                 └─────────────────────────────────────────┘
```

---

### 2. LangGraph Supervisor Pattern

```
  User input: "Research AI trends in 2025 and write a summary"
                              │
                              ▼
                    ┌─────────────────────┐
                    │     SUPERVISOR      │
                    │   GPT-4o-mini LLM   │
                    │                     │
                    │  Reads task +       │
                    │  conversation so far│
                    │  Picks next agent   │
                    │  or says "FINISH"   │
                    └──────────┬──────────┘
                               │
           ┌───────────────────┼──────────────────┐
           │ routes to         │                  │
           ▼                   ▼                  ▼
  ┌────────────────┐  ┌─────────────────┐  ┌──────────────────┐
  │  RESEARCHER    │  │     CODER       │  │   SUMMARIZER     │
  │                │  │                 │  │                  │
  │  system:       │  │  system:        │  │  system:         │
  │  "search and   │  │  "write clean   │  │  "distill into   │
  │  gather facts" │  │  code, test it" │  │  key insights"   │
  │                │  │                 │  │                  │
  │  tools:        │  │  tools:         │  │  tools: none     │
  │  web_search()  │  │  code_exec()    │  │  pure LLM        │
  └───────┬────────┘  └────────┬────────┘  └────────┬─────────┘
          │                    │                     │
          └────────────────────┴─────────────────────┘
                               │ result → messages[]
                               ▼
                    ┌─────────────────────┐
                    │     SUPERVISOR      │◄── loop
                    │  evaluates result   │
                    │  picks next or      │
                    │  returns FINISH     │
                    └─────────────────────┘

  Also available:
  ┌─────────────┬────────────────────────────────────────┐
  │  planner    │  breaks complex tasks into steps       │
  │  reviewer   │  checks quality + correctness          │
  │  critic     │  scores output 1-10, gives feedback    │
  └─────────────┴────────────────────────────────────────┘

  Max steps enforced → prevents infinite loops
  Same pipeline → different agent order per task
```

---

### 3. Request Flow — Triggering a Run

```
  FRONTEND                  BACKEND                  AI SERVICE
  ─────────                 ───────                  ──────────

  User clicks
  "Run Pipeline"
       │
       │  POST /api/runs
       │  { pipeline_id, input }
       ├──────────────────────►
       │                      │
       │                      │  1. Creates run record
       │                      │     status = "pending"
       │                      │
       │  { id, status }      │  2. Returns immediately
       │◄─────────────────────│     (does NOT wait for AI)
       │                      │
       │                      │  3. triggerAIService()
       │                      │     async — no await
       │                      │          │
       │                      │          │  POST /run
       │                      │          │  { run_id, input, config }
       │                      │          ├──────────────────►
       │                      │          │                  │
       │                      │          │                  │  build graph
       │                      │          │                  │  ainvoke()
       │                      │          │                  │
       │  polls every 2s      │          │                  │  agents run...
       │  GET /api/runs/:id   │          │                  │  (10-120s)
       ├──────────────────────►          │                  │
       │  { status: running } │          │                  │
       │◄─────────────────────│          │                  │
       │                      │          │  { output, steps }
       │  polls again...      │          │◄──────────────────
       │                      │          │
       │                      │  4. Saves to PostgreSQL
       │                      │     status = "completed"
       │                      │     output = final answer
       │                      │     steps = JSON array
       │                      │
       │  polls again         │
       ├──────────────────────►
       │  { status: completed,│
       │    output: "...",     │
       │    steps: [...] }     │
       │◄─────────────────────│
       │
       │  shows steps
       │  timeline + output
       │  stops polling
```

---

### 4. Database Schema

```
┌──────────────────────────────────────────────────────┐
│                        users                         │
├───────────────┬──────────────────────────────────────┤
│ id            │ UUID  PK  (uuid_generate_v4)         │
│ email         │ VARCHAR(255)  UNIQUE  NOT NULL        │
│ full_name     │ VARCHAR(200)  NOT NULL                │
│ password_hash │ VARCHAR(255)  NOT NULL  (bcrypt)      │
│ created_at    │ TIMESTAMPTZ  DEFAULT NOW()            │
└───────────────┴──────────────┬───────────────────────┘
                               │ 1:N
                               ▼
┌──────────────────────────────────────────────────────┐
│                      pipelines                       │
├───────────────┬──────────────────────────────────────┤
│ id            │ UUID  PK                             │
│ user_id       │ UUID  FK → users.id  CASCADE         │
│ name          │ VARCHAR(200)  NOT NULL               │
│ description   │ TEXT  DEFAULT ''                     │
│ config        │ JSONB  NOT NULL                      │
│               │  {                                   │
│               │    agents: ["researcher","coder"],   │
│               │    tools:  ["web_search"],           │
│               │    max_steps: 8,                     │
│               │    model: "gpt-4o-mini"              │
│               │  }                                   │
│ is_active     │ BOOLEAN  DEFAULT true                │
│ created_at    │ TIMESTAMPTZ                          │
│ updated_at    │ TIMESTAMPTZ                          │
└───────────────┴──────────────┬───────────────────────┘
                               │ 1:N
                               ▼
┌──────────────────────────────────────────────────────┐
│                         runs                         │
├───────────────┬──────────────────────────────────────┤
│ id            │ UUID  PK                             │
│ pipeline_id   │ UUID  FK → pipelines.id  CASCADE     │
│ user_id       │ UUID  FK → users.id  CASCADE         │
│ status        │ VARCHAR(20)                          │
│               │  "pending" │ "running"               │
│               │  "completed" │ "failed"              │
│ input         │ TEXT  NOT NULL                       │
│ output        │ TEXT  DEFAULT ''                     │
│ steps         │ JSONB  DEFAULT '[]'                  │
│               │  [{                                  │
│               │    agent: "researcher",              │
│               │    action: "searching...",           │
│               │    result: "found that...",          │
│               │    iteration: 0                      │
│               │  }, ...]                             │
│ error         │ TEXT  DEFAULT ''                     │
│ started_at    │ TIMESTAMPTZ                          │
│ completed_at  │ TIMESTAMPTZ                          │
│ created_at    │ TIMESTAMPTZ                          │
└───────────────┴──────────────────────────────────────┘

Indexes:
  idx_runs_pipeline  ON runs(pipeline_id)
  idx_runs_user      ON runs(user_id)
  idx_runs_status    ON runs(status)
```

---

### 5. Service Communication Map

```
  ┌────────────┐                            ┌─────────────────┐
  │  Next.js   │ ─── JWT + REST ──────────► │  Node.js :4000  │
  │  :3000     │ ◄── JSON responses ─────── │                 │
  └────────────┘                            └────────┬────────┘
                                                     │
                             ┌───────────────────────┼──────────────┐
                             │                       │              │
               HTTP POST     │                  SQL  │       pub/sub│
                             ▼                       ▼              ▼
                  ┌──────────────────┐   ┌──────────────┐   ┌──────────┐
                  │  FastAPI  :8000  │   │  PostgreSQL  │   │  Redis   │
                  │                  │   │  :5432       │   │  :6379   │
                  │  LangGraph runs  │──►│              │   │          │
                  │  agents here     │   │  all data    │   │  queue   │
                  └────────┬─────────┘   └──────────────┘   └──────────┘
                           │
                           │ HTTPS API calls
                           ▼
                  ┌──────────────────────┐
                  │     OpenAI API       │
                  │  gpt-4o-mini         │
                  │  (or gpt-4o)         │
                  └──────────────────────┘
```

---

### 6. Docker Compose Services

```
  docker compose up --build
        │
        ├── db  (postgres:15-alpine)  :5432
        │     healthcheck: pg_isready -U postgres
        │     volume: schema.sql → auto-runs on first start
        │
        ├── redis  (redis:7-alpine)  :6379
        │     healthcheck: redis-cli ping
        │
        ├── backend  (node:20-alpine)  :4000
        │     depends_on: db (healthy), redis (healthy)
        │     env: DATABASE_URL, JWT_SECRET, AI_SERVICE_URL
        │
        ├── ai-service  (python:3.11-slim)  :8000
        │     depends_on: db (healthy), redis (healthy)
        │     env: OPENAI_API_KEY, DATABASE_URL
        │
        └── frontend  (node:20-alpine)  :3000
              depends_on: backend, ai-service
              env: NEXT_PUBLIC_API_URL

  Services start in correct order via healthchecks.
  No race conditions.
```

---

## Quick Start

### Option A — Docker (1 command)

```bash
cd agent-platform
# Edit ai-service/.env → OPENAI_API_KEY=sk-your-key
docker compose up --build
# Open http://localhost:3000
```

### Option B — Local

```bash
# Terminal 1 — DB setup
createdb agentplatform
psql agentplatform < backend/src/models/schema.sql

# Terminal 2 — Backend
cd backend && npm install
cp .env.example .env   # edit JWT_SECRET + DATABASE_URL
npm run dev            # → :4000

# Terminal 3 — AI Service
cd ai-service
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env   # add OPENAI_API_KEY
uvicorn main:app --reload  # → :8000

# Terminal 4 — Frontend
cd frontend && npm install
npm run dev            # → :3000
```

---

## Project Structure

```
agent-platform/
├── docker-compose.yml
├── README.md
│
├── frontend/                         Next.js 14 + TypeScript
│   └── src/
│       ├── app/
│       │   ├── dashboard/page.tsx    stats + recent runs
│       │   ├── pipelines/
│       │   │   ├── page.tsx          list + delete
│       │   │   ├── new/page.tsx      create with agent picker
│       │   │   └── [id]/page.tsx     detail + run trigger
│       │   ├── runs/
│       │   │   ├── page.tsx          full history table
│       │   │   └── [id]/page.tsx     live step viewer
│       │   └── auth/login + register
│       ├── components/ui/index.tsx   Button, Card, Badge, Spinner
│       ├── components/layout/        Sidebar, DashboardLayout
│       ├── hooks/index.ts            usePipelines, useRuns, useAgents
│       ├── store/authStore.ts        Zustand auth
│       ├── lib/axios.ts              JWT interceptors
│       └── types/index.ts            TypeScript interfaces
│
├── backend/                          Node.js + Express
│   └── src/
│       ├── index.js                  app setup + routes
│       ├── middleware/auth.js        JWT verify
│       ├── models/db.js              PostgreSQL pool
│       ├── models/schema.sql         tables + indexes
│       └── routes/
│           ├── auth.js               register, login, me
│           ├── pipelines.js          CRUD + stats query
│           ├── runs.js               trigger + async AI call
│           └── agents.js             catalog endpoint
│
└── ai-service/                       FastAPI + LangGraph
    ├── main.py                       FastAPI app
    ├── agents/orchestrator.py        LangGraph graph builder
    ├── tools/agent_tools.py          web_search, code_executor
    └── routers/run_router.py         POST /run
```

---

## API Reference

```
Node.js Backend  :4000
─────────────────────────────────────────────────────────
POST  /api/auth/register    { email, full_name, password }
POST  /api/auth/login       { email, password } → { user, token }
GET   /api/auth/me          → user

GET   /api/pipelines        → pipeline[] (with total_runs, successful_runs)
POST  /api/pipelines        { name, description, config }
GET   /api/pipelines/:id    → pipeline
PATCH /api/pipelines/:id    { name?, config?, is_active? }
DELETE /api/pipelines/:id

POST  /api/runs             { pipeline_id, input } → run { status: pending }
GET   /api/runs             ?pipeline_id=&limit=20
GET   /api/runs/:id         → run + steps[]

GET   /api/agents           → agent catalog (6 agents)
GET   /api/agents/tools     → tools catalog

FastAPI AI Service  :8000
─────────────────────────────────────────────────────────
POST  /run                  { run_id, input, config } → { output, steps }
GET   /agents               → agent configs + tools
GET   /health               → { status: ok }
```

---

## Senior-Level Design Decisions

```
1. ASYNC EXECUTION
   Node.js fires triggerAIService() without awaiting.
   User gets { status: "pending" } instantly.
   Frontend polls every 2s until completed.
   → No HTTP timeouts for 60-second agent runs.

2. DYNAMIC SUPERVISOR ROUTING
   LangGraph supervisor decides at runtime which
   agent runs next based on conversation state.
   Not hardcoded chains — true orchestration.
   → Same pipeline, different paths per task.

3. JSONB FOR AGENT STEPS
   steps stored as JSONB[], not a separate table.
   No schema migrations when adding agent fields.
   Queryable via PostgreSQL JSONB operators.
   → Flexible without sacrificing queryability.

4. MULTI-TENANT BY DESIGN
   Every query filtered by user_id from JWT.
   Users never see each other's data.
   → Ready to add team/org layer on top.

5. REACT QUERY SMART POLLING
   refetchInterval: (q) =>
     q.state.data?.status === "running" ? 2000 : false
   Polls only while run is active, stops cleanly.
   → Zero wasted requests when run is done.

6. DOCKER HEALTHCHECKS
   Services declare healthy before dependents start.
   No race conditions between db + backend.
   → Reliable cold starts every time.
```

---

## Demo Flow

```
1. Register → http://localhost:3000/auth/register
2. Create pipeline → select: Researcher + Summarizer
3. Click "Run Pipeline"
4. Enter: "Research the latest AI agent frameworks in 2025"
5. Watch live — each agent step appears as it runs
6. Read final output when complete
```
