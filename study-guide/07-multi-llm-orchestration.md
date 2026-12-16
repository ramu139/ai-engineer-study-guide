# Phase 7 — Multi-LLM Orchestration

**Goal:** design systems that use several LLMs well. This skill separates good AI engineers from great ones.

**Definition in one line:** multi-LLM orchestration is choosing, calling, and combining several models so each request gets the best mix of quality, cost, speed, and reliability.

> **Animated lab:** open [Gateway & fallback](visual-lab.html#gateway) to watch a request route to a cheap model, escalate, and fail over.

```mermaid
flowchart LR
    C[Client] --> G[API gateway: auth, limits, logs]
    G --> R[Router: classify request]
    R --> S[Small / cheap model]
    R --> L[Long-context model]
    R --> V[Vision model]
    S --> A[Aggregator / validator]
    L --> A
    V --> A
    A -->|pass| O[Response + cache]
    A -->|fail| F[Fallback chain]
    F --> O
```

## 7.1 Why multi-LLM architecture

**Definition.** Multi-LLM architecture means using more than one model in one product instead of sending every request to one provider.

- No model is best at everything.
- **Cost:** use cheap models for easy tasks.
- **Reliability:** if one provider is down, use another.
- **Latency:** route simple queries to fast models.
- **Compliance:** some customers cannot use certain providers or regions.
- **Context:** send long documents to a long-context model and hard reasoning to a strong one.
- **Specialization:** code, vision, embeddings, and ultra-fast inference each have strong specialists.

**Watch out.** Every extra provider adds keys, billing, evals, and failure modes. Start with one strong provider and add a second only when a real need appears.

## 7.2 Routing strategies

**Definition.** Routing is the decision that picks a model for each request. It can use task type, user tier, budget, quality history, or latency.

**Task-based routing:**

| Task | Route to |
|---|---|
| Simple query | Small or cheap model |
| Hard reasoning | Strong frontier model |
| Long context | Long-context model |
| Code | Strong code model |
| Multimodal | Vision-capable model |
| Embeddings | Cheap embedding model |
| Lowest latency | Fast inference provider |

**Cost-based:** user tier (free → cheap, paid → strong), monthly spend cap, token budget, cache hit rate.
**Performance-based:** track quality per model per task, A/B test, feed user ratings back into routing, enforce latency SLOs.

**How to classify a query:** keyword or rule check first, then a small cheap LLM classifier that returns a label such as `simple`, `code`, or `long_context`. Log which model answered so you can audit and improve the routing.

## 7.3 Fallback architecture

**Definition.** Fallback is a chain of alternatives. When the primary model fails or is throttled, the request moves to the next option.

Chain: primary → secondary → tertiary → cache → static template.

```mermaid
flowchart LR
    R[Request] --> P[Primary: GPT-4o]
    P -->|ok| O[Answer]
    P -->|timeout or 429 or 5xx| S[Secondary: Claude]
    S -->|ok| O
    S -->|fail| T[Tertiary: cheaper model]
    T -->|ok| O
    T -->|fail| C[Cache: last known answer]
    C -->|miss| D[Static template or clear error]
```

**Circuit breaker:**
- Count failures per provider in a time window.
- **Open** the circuit after N failures: stop calling that provider.
- **Half-open:** allow one test request.
- **Closed** again on success.

**Rules:** retry only transient errors, with jitter. Retry in one layer only. Test the fallback path on purpose; an untested fallback is not a fallback.

## 7.4 Model Context Protocol (MCP)

**Definition.** MCP is an open standard from Anthropic. It gives models one common way to reach tools and data.

- **MCP vs function calling:** function calling is one model calling a function you defined in that request. MCP is a reusable server that exposes tools, resources, and prompts to any MCP client.
- **Servers** expose: tools (actions), resources (data), and prompts (templates).
- **Clients:** Claude Desktop, IDEs, or your own app.
- Build a server in Python (`mcp` SDK) or TypeScript. Wrap a database, API, or file system.
- MCP works well for multi-agent setups: many agents can share one tool server.
- **Security:** validate inputs, limit permissions, log calls, and never expose write tools without confirmation.

```mermaid
flowchart LR
    subgraph Clients
      A[Your app agent]
      B[IDE agent]
      C[Desktop agent]
    end
    A --> M[MCP client]
    B --> M
    C --> M
    M -->|tools, resources, prompts| S1[MCP server: Postgres]
    M --> S2[MCP server: Files]
    M --> S3[MCP server: Jira]
```

## 7.5 LLM orchestration frameworks

**Definition.** An orchestration framework gives you reusable building blocks for prompts, tools, memory, state, and multi-step flows.

**LangChain:** chains, agents, memory, and tools. `LLMChain`, `SequentialChain`, `ConversationalChain`, `RetrievalQA`. **LCEL** (`prompt | llm | parser`) composes steps. LangSmith traces runs.

**LangGraph:** graphs with state. Nodes are work; edges define flow (conditional, parallel). Shared state passes between nodes. Adds cycles, human-in-the-loop, streaming, and checkpointing. Use it for stateful workflows and multi-agent systems.

**LlamaIndex:** data connectors, index types (vector, summary, knowledge graph), query engines, and sub-question decomposition. Strong on RAG.

**CrewAI:** agents with roles, goals, and backstories; tasks and processes; tool use.

**AutoGen (Microsoft):** multi-agent conversation patterns. `AssistantAgent` and `UserProxyAgent`; code execution agents; group chat.

| Framework | Best at | Pick it when |
|---|---|---|
| LangChain | Prompt and tool composition | You want standard LLM building blocks |
| LangGraph | Stateful graphs with loops and human approval | You build agents or complex workflows |
| LlamaIndex | Retrieval and document QA | Your main problem is RAG |
| CrewAI | Role-based agent teams | Work splits naturally by role |
| AutoGen | Agent conversations and code execution | Agents must talk and run code |

## 7.6 Building a multi-LLM gateway platform

**Definition.** A multi-LLM gateway platform puts one API in front of many providers, with routing, cost control, fallback, caching, and observability.

```mermaid
flowchart TB
    C[Client request] --> G[API gateway: auth, rate limit, logging]
    G --> R[Router: task classification]
    R --> O[OpenAI]
    R --> CL[Claude]
    R --> GE[Gemini]
    R --> MI[Mistral]
    O --> A[Response aggregator and validator]
    CL --> A
    GE --> A
    MI --> A
    A --> CA[(Redis cache)]
    CA --> C
    G -. traces, cost, errors .-> OB[Observability]
```

**Components to build:**
- **Provider abstraction:** one interface with many provider adapters.
- **Intelligent router:** classify task, pick model, enforce policy.
- **Token counter:** count tokens per provider, user, and feature.
- **Cost tracker:** real-time spend per user and tenant.
- **Response validator:** schema and quality checks.
- **Fallback manager:** cascade through providers and breaker states.
- **Semantic cache manager:** match similar past queries safely.
- **Observability:** traces, metrics, logs, and alerts.

**Watch out.** Do not let the router become a black box. Every response should record the chosen provider, model, prompt version, token counts, latency, and why the route was chosen.

## Projects

- 🟢 **LLM Router Dashboard** – compare GPT-4, Claude, and Gemini side by side: tokens, cost, latency.
- 🟡 **Intelligent Multi-LLM Router** – classify query, route, fallback chain, cost tracking, cache.
- 🔴 **Production Multi-LLM Platform** – auth, per-user limits, routing, fallbacks, cost per feature, prompt versioning, A/B tests, streaming, MCP, Kubernetes.

## Check yourself

1. Name four reasons to route a query to a different model.
2. Draw the fallback chain and explain the circuit breaker states.
3. What does MCP add over plain function calling?
4. LangChain vs LangGraph: when do you pick LangGraph?
5. Which component stops one user from spending the whole budget?
6. Why should fallback logic live in one layer only?
