# Phase 13 — AI System Design

**Goal:** design AI systems that scale, stay reliable, and stay affordable.

**Definition in one line:** AI system design is the set of choices that turn a model into a product: components, data flow, model routing, latency, cost, failure handling, and monitoring.

```mermaid
flowchart LR
    R[1. Requirements] --> A[2. AI components]
    A --> D[3. Data flow]
    D --> M[4. Model selection]
    M --> S[5. Scalability]
    S --> C[6. Cost]
    C --> F[7. Reliability]
    F --> O[8. Monitoring]
    O -. iterate .-> R
```

## 13.1 Design framework (use in every interview)

**Definition.** The framework is an eight-step checklist that makes sure no important part of an AI design is missing.

1. **Clarify requirements:** functional (what it does) and non-functional (latency, users, uptime, budget).
2. **Find AI parts:** which tasks need a model, and which need normal code?
3. **Data flow:** how does data enter, move, and get stored?
4. **Model choice:** which model for each task, and why?
5. **Scalability:** what happens at 10× or 100× load?
6. **Cost:** what is the cost per user or per request?
7. **Reliability:** what happens when the model, provider, or network fails?
8. **Monitoring:** how do you know it works, and what do you alert on?

**How to use it.** Spend the first few minutes on requirements and numbers. A design for 100 internal users is very different from a design for 10 million public users. State assumptions out loud.

**Watch out.** Do not start with "we will use GPT-4". Start with the task, the constraints, and the data.

## 13.2 Classic designs

**Definition.** Classic designs are reusable architecture patterns for common AI products. Learn their shapes; then adapt the shapes to the requirements.

### Chatbot with memory

```mermaid
flowchart LR
    U[Chat UI] --> A[Backend API]
    A --> S[(Session store: Redis)]
    S --> C[Context builder]
    C --> L[LLM]
    L --> R[Response and cache]
    R --> U
    L -. fails .-> F[Fallback: cached reply or template]
```

How it works: load recent turns and a summary from Redis, build the prompt, call the model, save the new turn, and stream the answer. Fallback: cached answer or a safe template.

### RAG knowledge base

```mermaid
flowchart LR
    D[Documents] --> I[Ingestion: load, chunk, embed]
    I --> V[(Vector DB + metadata)]
    Q[User query] --> E[Embed query]
    E --> V
    V --> T[Retrieve top-k]
    T --> R[Rerank]
    R --> L[LLM with citations]
    L --> A[Answer]
```

How it works: retrieval finds relevant chunks; the prompt tells the model to use only those chunks and cite them. See [Phase 8](08-rag-vector-db.md).

### Recommendation with LLM

```mermaid
flowchart LR
    U[User profile] --> E[Embed profile]
    E --> V[(Vector DB similarity)]
    V --> C[Candidates]
    C --> S[LLM scoring and explanation]
    S --> R[Rerank]
    R --> O[Results]
    O --> F[Feedback updates profile embedding]
```

How it works: use cheap vector search to narrow millions of items to a short list, then use an LLM to score or explain only that short list. Never send the full catalogue to an LLM.

### PDF Q&A at scale (10K users)

```mermaid
flowchart LR
    U[Upload PDF] --> H{Hash already seen?}
    H -->|yes| D[Return existing document ID]
    H -->|no| Q[Queue job]
    Q --> X[Extract text]
    X --> C[Chunk and embed]
    C --> S[(Vector store)]
    S --> A[Ready for queries]
    A --> QA[Query: embed, retrieve, rerank, stream]
```

How it works: hash the file to skip duplicates. Do heavy extraction in a queue, not in the request. Use query-level or semantic caching only after review (near-identical questions about different documents can be dangerous).

### AI customer support

```mermaid
flowchart LR
    M[Message] --> I[Intent classifier]
    I --> R{Router}
    R -->|low confidence| H[Human agent]
    R -->|high confidence| K[RAG knowledge base]
    K --> L[LLM answer]
    L --> Q[Quality and policy check]
    Q -->|pass| U[Reply]
    Q -->|fail| H
    U --> DB[(Postgres: conversation)]
    H --> DB
```

Track session state in Redis and conversation history in Postgres. Escalate when confidence is low, when a policy check fails, or when the user asks for a human.

## 13.3 Where to run inference

**Definition.** Inference placement is the choice of where the model runs: server, browser, edge, or a background worker.

| Placement | Pros | Cons | Use when |
|---|---|---|---|
| Backend API | Secure, logs, easy scaling | More latency | Most cases |
| Client browser | Fast, offline | Model exposed, small only | Small local models |
| Edge (Cloudflare Workers) | Low latency and secure | Limited models | Autocomplete |
| Async queue | Absorbs spikes, cheap | Delayed reply | Long jobs |

**Rule of thumb.** Keep model keys and business logic on the server. Move work to a queue when it takes longer than a few seconds or does not need an immediate reply.

## 13.4 Caching strategies

**Definition.** Caching stores a previous result so a similar request can reuse it. It cuts latency and cost but adds a freshness and correctness risk.

- **Exact match:** hash the normalised prompt (SHA-256) → Redis key. Simple and safe. Good for template prompts.
- **Semantic cache:** embed the query; return a cached answer if cosine similarity is above a threshold. Good for repeated chat questions. Watch for false matches.
- **Prompt template cache:** cache the rendered template or the static prefix, then fill variables. Good for structured generation.
- **Provider prompt cache:** keep static system text and documents first, so the provider can reuse the processed prefix (see [L20](12-mlops-llmops.md#l20-caching)).

**Watch out.** Never cache across tenants. Never semantically cache personalised or time-sensitive answers. Measure exact and semantic hit rates separately.

## 13.5 Async architecture

**Definition.** Async architecture moves slow work out of the request path. The user gets an acknowledgement now and the result later.

Use async when latency is over 2–3 seconds, processing is heavy, or the user does not need an immediate answer.

```mermaid
sequenceDiagram
    participant C as Client
    participant A as API
    participant Q as Queue
    participant W as Worker
    participant D as Database
    C->>A: POST /task
    A->>Q: enqueue job
    A-->>C: 202 Accepted + task_id
    W->>Q: take job
    W->>D: update status and result
    C->>A: GET /task/{id}
    A->>D: read status
    A-->>C: status + result or progress
```

This pattern survives page reloads and traffic spikes. A webhook can replace polling.

## 13.6 Cost-aware architecture

**Definition.** Cost-aware architecture picks model, context size, and caching per feature so cost stays inside a budget without hurting the user experience.

**Per-feature model selection:** autocomplete → small cheap model; summarization → small or mid model; complex QA → strong model; embeddings → cheap embedding model; classification → fine-tuned small model.

**Reduce cost:**
- Compress prompts and set `max_tokens`.
- Cache (often 50–70% savings for repeat-heavy apps; measure your own hit rate).
- Downgrade models for free-tier users.
- Batch async work.
- Trim context to what is needed.
- Put static prefix content first for prompt caching.

```mermaid
flowchart LR
    R[Request] --> T{User tier and task}
    T -->|simple or free| C[Cheap model]
    T -->|hard or paid| S[Strong model]
    C --> CB{Cache hit?}
    S --> CB
    CB -->|yes| O[Return cached]
    CB -->|no| L[Call model, log tokens and cost]
    L --> O
```

**Watch out.** A design that ignores cost will fail review. Always give a number: estimated cost per 1,000 requests and per active user per month.

## Projects

- 🟢 **Design Doc** – five pages for an AI feature: architecture, data flow, model, cost, fallback.
- 🟡 **Cost Calculator Tool** – estimate spend across providers and tiers; show cost by model, feature, and user tier.
- 🔴 **Full System Implementation** – build one classic design; production-grade; write ADRs (Architecture Decision Records).

## Check yourself

1. Name the eight steps of the design framework in order.
2. When do you use a queue instead of a direct API call?
3. What is the risk of a semantic cache, and how do you limit it?
4. Give five ways to cut cost per user.
5. What should happen when the LLM provider times out?
6. Why should you not send a whole product catalogue to an LLM for ranking?
