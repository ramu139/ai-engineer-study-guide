# FDE + AI Engineer Study Plan — 2 Months (8 Weeks)

**FDE = Forward Deployed Engineer.** This engineer works at the customer site. They find the problem, build the AI solution, deploy it in the customer's systems, and train the customer's team.

## How this plan works

- The 42-week plan is compressed about 5x. This needs **full-time study: about 35–40 hours per week, 6 days on, 1 day off.** It does not work at 15 hours per week.
- Build **one repo** (the "platform") and grow it every week. Each phase's 3 projects are features added to that repo. This is the only way to finish in 8 weeks.
- **Hard projects are "lite".** Each Hard project extends its Medium project. Do not start from zero.
- **FDE layer, every week:** write the customer problem in one paragraph, demo your work to one person, deploy it on a machine that is not your laptop, and write a handover README.
- The roadmap order is kept: 0 → 1 → 2 (lite) → 6 → 7 → 8 → 9 → 14 → 17 → 13 → 12 → 13 → Capstone.

---

## Week 1 — Foundations: Mindset + Python + Math (lite)

**Phases:** 0, 1, 2 (lite)

**Topics**
- Phase 0: AI Engineer vs ML Engineer, FDE role, market demand.
- Phase 1: types, collections, control flow, functions, OOP, comprehensions, file/JSON I/O, errors, NumPy, Pandas.
- Phase 1: async/await, `asyncio.gather`, `httpx`, streaming.
- Phase 1: venv, pytest, ruff, type hints, `.env`.
- Phase 2 (lite): vectors, dot product, cosine similarity, matrices, SVD (high level).
- Phase 2 (lite): derivatives, chain rule, gradient, probability basics.

**Projects (Phase 1)**
- 🟢 Easy: **Python AI Toolkit CLI** — CLI that calls OpenAI to summarize, translate, and score sentiment.
- 🟡 Medium: **Async Multi-API Caller** — call OpenAI + Anthropic + Gemini at once, retries, rich display.
- 🔴 Hard (lite): **Data Pipeline** — CSV → clean → chunk → embed. One file, resume support. Skip full batching.

**Projects (Phase 2)**
- 🟢 Easy: **Cosine Similarity Search** — NumPy semantic search over 50 sentences.
- 🟡 Medium: **Gradient Descent Visualizer** — linear + logistic regression, loss curves.
- 🔴 Hard: **Neural Network from Scratch** — stretch goal only. Skip if behind.

**FDE lens:** The Hard pipeline reads messy customer CSV and writes a data-quality report.

**Checkpoints**
- Week 1, Day 5: async code calls 2 APIs at once and handles one failure.
- Week 1, Day 7: pipeline runs on 1,000 rows, skips bad rows, and `pytest` passes.
- You can explain cosine similarity and gradient descent in plain words.

---

## Week 2 — LLM Engineering + Multi-LLM Orchestration

**Phases:** 6, 7

**Topics**
- 6.1 LLM fundamentals: context window, KV cache, tokenization, positional encodings.
- Prompting: zero/few-shot, Chain-of-Thought, self-consistency, ReAct, JSON output.
- APIs: OpenAI, Claude, Gemini, Mistral, Groq, NVIDIA. Streaming, tokens, cost.
- Security: keys in `.env`, backend proxy, per-user rate limits, logging.
- 7.1–7.2 Why multi-LLM. Task, cost, and performance routing.
- 7.3 Fallback chains and circuit breaker.
- 7.4 MCP: build one small MCP server in Python.
- 7.5 LangChain and LangGraph basics.

**Projects (Phase 6)**
- 🟢 Easy: **Multi-Provider AI Chatbot** — one chat UI, 2 providers.
- 🟡 Medium: **Production LLM API Service** — FastAPI proxy, rate limits, token count, cost tracking.
- 🔴 Hard (lite): **LLM Gateway** — routing, fallback, cost tracking, prompt logging. Merge with Phase 7 Hard.

**Projects (Phase 7)**
- 🟢 Easy: **LLM Router Dashboard** — compare 3 models side by side: tokens, cost, latency.
- 🟡 Medium: **Intelligent Multi-LLM Router** — classify query, route, fallback, cache.
- 🔴 Hard (lite): **Multi-LLM Platform** — add auth, per-user limits, A/B test flag to the gateway. This becomes the Capstone base.

**FDE lens:** Write a one-page data-flow answer: "Where does my data go?" Show keys stay on the server.

**Checkpoints**
- Streaming works with 2 providers.
- No API key appears in the frontend.
- Router sends cheap queries to a cheap model and hard queries to a strong model.
- Fallback works when one provider fails.
- Cost per user shows on the dashboard.

---

## Week 3 — RAG + AI Agents

**Phases:** 8, 9

**Topics**
- RAG vs fine-tuning. Embeddings and embedding models.
- Chunking: fixed, sentence, recursive, semantic. Chunk size vs overlap.
- Vector DBs: Chroma, Qdrant, Pinecone, pgvector.
- Advanced retrieval: hybrid search (BM25 + vector), reranking, HyDE, multi-query, compression.
- Multi-tenant isolation, caching, "I don't know" fallback, RAGAs evaluation.
- Agents: LLM + tools + memory + planning. ReAct, plan-and-execute.
- Function calling and tool use across providers.
- Multi-agent with LangGraph. Safety: confirmations, cost caps, sandboxing.

**Projects (Phase 8)**
- 🟢 Easy: **Chat with Your PDF** — upload, chunk, embed, ask.
- 🟡 Medium: **Multi-Document Knowledge Base** — PDF/DOCX/TXT/web, hybrid search, source citations.
- 🔴 Hard (lite): **Enterprise RAG** — 2 tenants with isolation, reranking, RAGAs score on 10 questions.

**Projects (Phase 9)**
- 🟢 Easy: **ReAct Agent with Web Search** — web search + calculator + date tools.
- 🟡 Medium: **Code Review Agent** — Reviewer, Improver, Tester agents in LangGraph.
- 🔴 Hard (lite): **Research Agent** — split question, search, cite sources, human approval step, write report.

**FDE lens:** Run a tenant isolation test and show the result to the user. It builds trust.

**Checkpoints**
- Answers show source chunks.
- Hybrid + rerank beats vector-only on your 10 test questions.
- Tenant A's data never appears in Tenant B's answers.
- The agent calls a real tool, stops on its own, and asks for approval before risky actions.
- Agent cannot pass your cost limit.

---

## Week 4 — SQL & Databases + Safety & Governance

**Phases:** 14, 17

**Topics**
- Core SQL: SELECT, JOINs, GROUP BY, HAVING, subqueries, window functions.
- Schema design, indexing, migrations, partitioning.
- pgvector and HNSW index. Redis, MongoDB, DynamoDB use cases.
- Safety basics: alignment, hallucination, bias.
- Prompt injection: direct, indirect, defenses, red teaming.
- Privacy: PII, GDPR, data residency, right to erasure.
- Transparency: model cards, SHAP, LIME.
- Moderation, audit trails, incident response, EU AI Act, NIST AI RMF.

**Projects (Phase 14)**
- 🟢 Easy: **AI Usage Analytics Dashboard** — cost per user, top features, error rates.
- 🟡 Medium: **pgvector Semantic Search** — Postgres + pgvector + HNSW index + FastAPI.
- 🔴 Hard (lite): **Platform Schema** — users, conversations, tokens, embeddings, prompt versions, A/B tests. Add migrations.

**Projects (Phase 17)** — README gives no projects here. These are FDE additions.
- 🟢 Easy: **Prompt Injection Test Suite** — 20 attacks against your Week 2/3 app. Fix weak points.
- 🟡 Medium: **PII Masking Proxy** — mask email, phone, ID before the LLM. Keep an audit log.
- 🔴 Hard (lite): **Compliance Pack** — model card, threat model, red-team report, incident playbook, EU AI Act checklist.

**FDE lens:** Ask for 10 real customer questions and answer them in SQL. Save these queries.

**Checkpoints**
- You write a 5-table JOIN without help.
- pgvector search returns correct results with the HNSW index.
- 16 of 20 injection attacks are blocked.
- PII proxy masks a test file with emails, phones, and IDs.
- All 5 compliance documents exist.

---

## Week 5 — MLOps/LLMOps + AI System Design

**Phases:** 12, 13

**Topics**
- Data versioning (DVC), validation, experiment tracking (MLflow or W&B).
- Evaluation: LLM-as-judge, A/B, shadow, canary.
- Serving: FastAPI, LiteLLM, Ollama, vLLM. Quantization basics.
- Docker, Compose, Kubernetes basics, Helm, autoscaling.
- Monitoring: Langfuse, Prometheus, Grafana. PII masking, audit logs.
- 13.1–13.2 Design framework. Classic designs: chatbot with memory, RAG, async pipelines.
- 13.3–13.5 Async architecture, cost optimization (cache, downgrade, batch).
- FDE discovery script, scoping doc, success metrics, pilot plan.

**Projects (Phase 12)**
- 🟢 Easy: **Dockerize an AI API** — health check, logs, env vars, deploy to Render or Railway.
- 🟡 Medium: **LLMOps Monitoring Dashboard** — tokens, latency, error rate, cost per user, alerts.
- 🔴 Hard (lite): **Platform on Kubernetes** — Compose first, then one K8s deployment with HPA. Add CI/CD.

**Projects (Phase 13)**
- 🟢 Easy: **Design Doc for an AI Feature** — 5 pages: architecture, data flow, model choice, cost, fallback, customer metric.
- 🟡 Medium: **Cost Calculator Tool** — estimate cost across providers and user tiers.
- 🔴 Hard (lite): **Implement One Classic Design** — use your platform. Write 2 ADRs (Architecture Decision Records).

**FDE lens:** Practice an offline install with Docker Compose. Write the runbook. Run a 30-minute mock discovery call.

**Checkpoints**
- API runs in a container with a health check.
- Dashboard shows cost and latency per user.
- You can install the app from the README on a clean machine.
- Cost calculator is within about 10% of a real invoice.
- A peer reviews your design doc. You can write a 1-page customer scope.

---

## Week 6–8 — Capstone + FDE Delivery

**Capstone:** Multi-LLM AI Platform. Build it on the Week 2 gateway repo.

### Week 6 — Core platform
- Architecture doc. Repo clean-up.
- API gateway: auth, per-user API keys, rate limits.
- Multi-LLM router with cost control.
- Fake customer: 2 teams, messy documents, 10 test questions.

**Checkpoint:** Login works. Two users have separate keys, limits, and cost totals. Router falls back correctly.

### Week 7 — RAG + Agents + UI
- RAG engine: several document types, hybrid search, reranking, citations.
- Agent orchestrator + MCP tools + streaming + conversation memory (Redis).
- React admin panel: usage, cost, model performance.
- Tenant isolation retest.

**Checkpoint:** RAG answers cite sources. Agent uses a tool and stops safely. Admin panel shows live cost and latency.

### Week 8 — Operate + Hand over
- Prompt versioning, A/B test flag, cost dashboard.
- Langfuse + Prometheus + Grafana. CI/CD pipeline. Deploy to Kubernetes.
- Handover pack: README, runbook, demo video (10 min), security/compliance pack, cost report, 1-page case study.

**Capstone checkpoints**
- **Build:** public demo works. Load test runs without errors.
- **Operate:** install from README on a clean machine. Dashboard shows cost, latency, errors per user.
- **FDE:** demo video, case study with problem → solution → measured result, security pack, cost-per-user estimate.

---

## Summary table

| Week | Phases | Projects | Main checkpoint |
|---|---|---|---|
| 1 | 0, 1, 2 (lite) | 6 | Async calls work; data pipeline runs; math basics explained |
| 2 | 6, 7 | 6 | Multi-provider chat; router with fallback; cost tracking |
| 3 | 8, 9 | 6 | RAG with citations; tenant isolation; safe agent with cost cap |
| 4 | 14, 17 | 6 | SQL joins; pgvector; injection suite; PII proxy; compliance pack |
| 5 | 12, 13 | 6 | Docker + monitoring; clean install; design doc; cost tool |
| 6 | Capstone | — | Gateway, auth, limits, router |
| 7 | Capstone | — | RAG, agents, MCP, admin panel |
| 8 | Capstone | — | Kubernetes deploy, observability, handover pack |

## Rules to finish on time

1. **One repo.** Do not create new projects from zero. Add features to the platform.
2. **Hard = lite.** Ship the smallest working version. Upgrade later only if you have time.
3. **Checkpoint rule:** if a checkpoint fails, spend half a day on the gap. Then move on. Do not stop the plan.
4. **Skip list for 2 months:** full neural network from scratch, full enterprise RAG, full K8s platform, deep bias/fairness work, cloud certification. Do the lite versions.
5. **FDE habit daily:** one demo, one handover note, one deploy check.
