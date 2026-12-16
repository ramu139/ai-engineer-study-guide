# Capstone — Production Multi-LLM AI Platform

**Goal:** build one production system that shows every skill in the roadmap.

**Definition in one line:** a multi-tenant AI platform is a shared service that lets many teams call models, search their own documents, and run agents, with cost limits, safety controls, and monitoring built in.

```mermaid
flowchart TB
    C[Web client] --> G[API gateway: auth, rate limit, tenant key]
    G --> CH[Chat service]
    G --> RG[RAG service]
    G --> AG[Agent service]
    CH --> RT[Router: cost, quality, fallback]
    RT --> P[Providers: OpenAI, Claude, Gemini, Mistral via LiteLLM]
    RG --> V[(Vector DB: pgvector or Qdrant)]
    RG --> RT
    AG --> RT
    AG --> MCP[MCP tools: read, write with approval]
    CH --> R[(Redis: memory, cache, rate limits)]
    CH --> DB[(Postgres: users, usage, prompts)]
    RT --> DB
    AG --> DB
    G -. traces .-> LF[Langfuse]
    RT -. metrics .-> PR[Prometheus and Grafana]
    DB --> AD[Admin dashboard: cost, latency, quality]
```

## What you build

A multi-tenant AI platform as the base for all your products. Any team can use it to call LLMs, search its documents, and run agents, with cost tracking, limits, and monitoring.

## Core components

**Definition.** Each component has one job. Keep responsibilities separate so you can test and scale them independently.

1. **API gateway** – authentication, per-user API keys, rate limits, request routing.
2. **Multi-LLM router** – route across OpenAI, Claude, Gemini, and Mistral; fallback chains; cost-based choice.
3. **RAG engine** – multi-document, multi-tenant retrieval with citations, hybrid search, and reranking.
4. **Agent orchestrator** – multi-agent workflows with tools, memory, approval steps, and per-run budgets.
5. **MCP integration** – one tool layer for all agents (databases, files, APIs).
6. **Observability** – Langfuse traces, Prometheus metrics, Grafana dashboards, and OpenTelemetry.
7. **Admin dashboard** – usage, cost per user and feature, model performance, prompt versions.
8. **CI/CD** – automated tests, prompt evals, eval gate, and deploy pipeline.

## Stack

- **Backend:** FastAPI (Python), async everywhere.
- **Data:** PostgreSQL + pgvector, Redis, Chroma or Qdrant.
- **LLM providers:** OpenAI, Anthropic, Google AI, Mistral via LiteLLM.
- **Orchestration:** LangChain + LangGraph.
- **Infra:** Docker, Kubernetes, GitHub Actions.
- **Monitoring:** Langfuse, OpenTelemetry, Prometheus, Grafana.
- **Frontend:** React + TypeScript.

## Features to implement

- Multi-tenant user management; per-user API keys.
- Intelligent model routing with cost optimization.
- RAG over multiple document types, with citations.
- Streaming responses.
- Conversation memory in Redis.
- Prompt version management and rollback by label.
- A/B tests for prompts and models.
- Cost tracking dashboard and per-tenant budgets.
- Usage limits and billing.
- Admin panel with observability.

## Suggested build order (6 phases)

**Definition.** Build in thin vertical slices. Each phase should leave a system that runs and can be tested.

1. **Skeleton:** repo, auth, API gateway, rate limits, health checks, Docker Compose (Postgres, Redis).
2. **LLM path:** provider abstraction, router, fallback, token counting, cost log in Postgres.
3. **RAG:** ingest → chunk → embed → pgvector/Qdrant; retrieval + rerank; citations; tenant filter.
4. **Agents:** LangGraph workflows, MCP tool server, approval step, cost cap, audit log.
5. **Observability + admin:** Langfuse traces, Prometheus metrics, Grafana dashboard, admin UI.
6. **Ship:** CI/CD with tests and prompt evals, Kubernetes + HPA, runbook, demo video.

```mermaid
flowchart LR
    A[1. Skeleton] --> B[2. LLM path]
    B --> C[3. RAG]
    C --> D[4. Agents]
    D --> E[5. Observability and admin]
    E --> F[6. Ship]
```

## Architecture (target)

```
Client → API Gateway (auth, rate limit)
       → Chat Service → Router → Providers (OpenAI / Claude / Gemini / Mistral)
       → RAG Service → Vector DB
       → Agent Service → MCP Tools
       → Cost/Usage Logger → PostgreSQL
       → Cache and memory (Redis)
       → Traces → Langfuse / Prometheus / Grafana
```

## Design rules

- **Tenant isolation everywhere:** every query filters on tenant. Test it with two tenants and a deliberate leak attempt.
- **Fail safely:** fallback provider → cache → clear error. Never leave the user with a hung request.
- **Log cost on every call:** provider, model, tokens in/out, cached tokens, latency, user, feature.
- **Version prompts:** store prompt text and version with each response.
- **Secrets:** all keys in env or a secret manager. Never in code or the frontend.
- **Evaluate changes:** a golden test set runs in CI for prompt and model changes.
- **Budget every agent run:** max steps, max dollars, wall-clock limit, and a loop detector.
- **Never let the model pick raw SQL or credentials:** tools take typed arguments; the server builds the query.

## Definition of done

- Public demo link works; load test passes without errors.
- Install from the README on a clean machine (Docker Compose).
- Admin panel shows cost, latency, and errors per user and per feature.
- Traces are visible in Langfuse; metrics are on Grafana; alert rules are set.
- Security: no secret leaks; PII masking on; rate limits enforced; tenant isolation tested.
- Handover: README, runbook, 10-minute demo video, one-page case study (problem → solution → measured result), and cost-per-user estimate.

## Check yourself

1. Which component decides the model for a request, and what inputs does it use?
2. Where does tenant isolation get enforced in the RAG path?
3. What happens when the primary provider fails, in exact order?
4. How do you know a new prompt is better before it reaches all users?
5. What is the cost per active user per day, and how is it measured?
6. How do you stop one agent run from spending the whole monthly budget?
7. Why should retry logic exist in only one layer?
