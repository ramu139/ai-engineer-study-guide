# Phase 12 — MLOps, LLMOps & Production Systems

Goal: ship AI systems that stay reliable, safe, observable, and affordable.

This file has two parts:

- **Part A — MLOps foundations (roadmap 12.1–12.10).** How models and data are versioned, trained, tested, deployed, and monitored.
- **Part B — LLMOps production playbook (31 topics).** How LLM applications are run in production: gateways, evals, traces, guardrails, cost control, GPUs, and incidents.

> **How to use this file.** Read the definition first. Then read "How it works". Then trace the diagram with your finger. Do the projects at the end. Use the [Visual Lab](visual-lab.html#lifecycle) for the animated versions of the lifecycle, gateway, RAG, agent, and canary flows.

**Contents:** [Part A](#part-a--mlops-foundations-roadmap) · [Part B](#part-b--llmops-production-playbook-31-topics) · [Projects](#projects) · [Check yourself](#check-yourself)

---

# Part A — MLOps foundations (roadmap)

## 12.1 Data management and versioning

**Definition.** Data management means controlling where data comes from, what shape it must have, which version a model used, and how features are served. Model ops without data ops is not reproducible.

| Term | Plain meaning | Tools | Why it matters |
|---|---|---|---|
| Data versioning | Record the exact dataset snapshot used by each run | DVC, lakeFS | "Which data trained this model?" must have one answer. |
| Data validation | Automatic checks on schema, types, ranges, and nulls | Great Expectations, Pandera | Bad data should fail before training, not after release. |
| Data lineage | The path from source → transform → dataset → model → deployment | OpenLineage, Marquez | Shows what breaks when an upstream table changes. |
| Feature store | A shared store for features. Offline store for training, online store for low-latency serving | Feast, Tecton | Stops training and production from calculating features differently. |
| Data pipeline | A scheduled workflow of data steps | Airflow, Prefect, Luigi | Makes ingestion and training repeatable and observable. |

**How it works.** A pipeline extracts raw data, validates it, writes a versioned dataset, and records lineage. Training reads that exact version. Features are defined once and served from the feature store to both training and inference.

```mermaid
flowchart LR
    A[Sources: DB, files, events] --> B[Validate schema and ranges]
    B -->|pass| C[Versioned dataset: DVC pointer]
    B -->|fail| X[Stop and alert]
    C --> D[Feature store: offline for training, online for serving]
    D --> E[Train and evaluate]
    E --> F[Model registry]
    F --> G[Serve in production]
    C -. lineage .-> H[(Lineage graph)]
    F -. lineage .-> H
```

**Example.** DVC keeps small pointer files in Git while the actual data lives in S3. `dvc add data/train.parquet`, then `dvc push`, then commit the `.dvc` file. A teammate runs `dvc pull` and gets the same bytes.

**Watch out.** A feature store does not fix a broken feature definition. It only makes one definition available in two places. Point-in-time correctness is still your job.

## 12.2 Experiment tracking

**Definition.** Experiment tracking records each training or tuning attempt: inputs, settings, code version, outputs, and scores. It lets you compare runs and reproduce the best one.

- **W&B** is hosted and strong for visual comparison and collaboration.
- **MLflow** is open source and includes tracking, a model registry, projects, and newer GenAI evaluation and tracing features.
- Log: hyperparameters, metrics, artifacts (model, plots, eval tables), data version, code commit, environment versions.
- Compare runs on the same validation data. Report the winner with evidence.

**How it works.** Start a run, log parameters, train, log metrics at each step, save artifacts linked to the run, then compare. In LLM work, log prompt version, model ID, retrieval settings, dataset hash, quality, cost, and latency.

**Watch out.** A run compared on a different dataset is not a comparison. Log the dataset hash or version.

## 12.3 Training infrastructure

**Definition.** Training infrastructure is the compute, memory, and software used to train or fine-tune models.

- **GPU clouds:** AWS (SageMaker, EC2), GCP (Vertex AI), Azure Machine Learning.
- **PyTorch DDP (Distributed Data Parallel):** each GPU holds a full model copy and processes a different data batch; gradients are averaged. Good for models that fit on one GPU.
- **DeepSpeed:** ZeRO stages shard optimizer state, gradients, and parameters across GPUs. Use when the model or training memory does not fit.
- **FSDP (Fully Sharded Data Parallel):** PyTorch's native way to shard parameters, gradients, and optimizer state; gathers parameters per layer as needed.
- **Mixed precision:** FP16 or BF16 for most math, FP32 for sensitive parts. Faster and smaller, with small precision risk.
- **Checkpointing:** save weights and optimizer state regularly so a failure does not erase hours of work.
- **Monitoring:** watch loss, validation score, learning rate, GPU memory, temperature, and throughput. Alert on divergence or idle GPUs.

**How it works.** Start with one GPU. If the model fits but data loading or batch size limits speed, use DDP. If the model or optimizer state does not fit, use FSDP or DeepSpeed. Use BF16 where the hardware supports it. Save checkpoints to durable storage.

**Watch out.** More GPUs do not always mean faster training. Communication, data loading, and small per-GPU batches can make distributed training slower.

## 12.4 Evaluation and testing

**Definition.** Evaluation measures whether a model or system is good. Offline evaluation happens before release. Online evaluation happens with real users.

| Type | Method | Question it answers |
|---|---|---|
| Offline | Task benchmark | Does it solve the task on a fixed test set? |
| Offline | Human review with a written guide | Do experts agree the output is good? |
| Offline | LLM-as-judge | Can a pinned judge model score many answers cheaply? |
| Offline | Red teaming | How does it fail when attacked? |
| Online | A/B test | Which version wins on real user metrics? |
| Online | Shadow deployment | Does the candidate behave well on live inputs without affecting users? |
| Online | Canary release | Is a small slice of real traffic safe on the new version? |
| Online | User feedback | What do thumbs, edits, retries, and escalations say? |

```mermaid
flowchart LR
    A[Offline suite: golden, safety, format] -->|gate pass| B[Shadow: copy live traffic, return nothing]
    B --> C[Canary: 1, 5, 25, 50, 100%]
    C --> D[A/B or full release]
    D --> E[Feedback and online scores]
    E --> A
```

**Watch out.** LLM-as-judge is a measurement tool, not truth. Fix the judge model and prompt, calibrate it against human labels, and re-check it when either changes.

## 12.5 Deployment and serving

**Definition.** Serving is exposing a model through an interface that applications can call. An API server handles requests; an inference backend runs the model efficiently.

**API frameworks:** FastAPI (standard for Python ML APIs), Flask (simple, lower throughput), gRPC (fast internal service calls), BentoML (ML packaging and serving), Ray Serve (distributed Python serving).

**Serving optimizations:** quantization (fewer bits per weight), pruning (remove low-value weights), knowledge distillation (small student model), ONNX (portable graph format), TensorRT (NVIDIA optimization). See [Phase 15](15-quantization-optimization.md) for details.

**Inference backends:**

| Backend | Best for | Key idea |
|---|---|---|
| Ollama | Local development, laptop demos | Easy model download and local chat API |
| vLLM | High-throughput self-hosted LLM API | PagedAttention, continuous batching, prefix caching |
| TGI | Hugging Face production serving | Production server for HF models |
| LiteLLM | One API across many providers | Gateway and SDK, not a model engine |
| NVIDIA NIM | NVIDIA-optimized containers | Packaged optimized inference |

**How it works.** FastAPI receives a request, validates it, calls the provider or inference engine, streams or returns the output, and records usage. The engine batches requests and manages GPU memory.

**Watch out.** Do not expose a raw model endpoint without auth, rate limits, timeouts, and input limits.

## 12.6 Containerization and orchestration

**Definition.** A container packages code and dependencies into one image. Orchestration runs and scales many containers across machines.

- **Docker:** build an image from a `Dockerfile`. Use multi-stage builds so compilers and test tools stay out of the final image.
- **Docker Compose:** run several services locally, such as API + Redis + Postgres.
- **Kubernetes (K8s):** Pods (smallest run unit), Deployments (desired replicas), Services (stable network name), ConfigMaps and Secrets.
- **Helm:** packages K8s manifests as versioned charts with values.
- **HPA (Horizontal Pod Autoscaler):** adds or removes pods based on CPU, memory, or custom metrics such as queue depth.
- **GPU scheduling:** request `nvidia.com/gpu` in the pod spec; put GPU workloads on dedicated node pools with taints and tolerations.

**Example Dockerfile shape:**

```dockerfile
FROM python:3.12-slim AS builder
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir --target /deps -r requirements.txt

FROM python:3.12-slim
WORKDIR /app
COPY --from=builder /deps /usr/local/lib/python3.12/site-packages
COPY app ./app
USER 10001
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
```

**Watch out.** HPA on CPU is often wrong for LLM services. Queue depth, KV-cache use, or concurrency are better signals (see L24).

## 12.7 Cloud deployment

**Definition.** Cloud deployment means choosing managed services for compute, storage, networking, and monitoring.

| Cloud | Managed ML | Serverless containers | Kubernetes | Storage | Monitoring |
|---|---|---|---|---|---|
| AWS | SageMaker, EC2 | Lambda, ECS Fargate | EKS | S3 | CloudWatch |
| GCP | Vertex AI | Cloud Run | GKE | Cloud Storage, BigQuery | Cloud Monitoring |
| Azure | Azure Machine Learning, Azure OpenAI | Container Apps | AKS | Blob Storage | Azure Monitor |

**How it works.** Put models and datasets in object storage. Build containers in a registry. Run inference on a managed service or K8s. Keep secrets in the cloud secret manager. Send logs, metrics, and traces to one observability stack. Use IAM roles instead of long-lived keys where possible.

**Watch out.** Services differ in quotas, model IDs, regions, and data-residency rules. Check them before you design the deployment.

## 12.8 Monitoring and logging

**Definition.** Monitoring collects numbers over time and alerts when they cross a limit. Logging records individual events for debugging and audit.

**LLM-specific signals:** tokens per user and feature, cost per request, latency p50/p95/p99, time to first token, provider error and throttle rates, retrieval hit rate, prompt version, response quality score, hallucination or grounding score, guardrail triggers, drift, and user feedback.

**Tools:** LangSmith (LangChain tracing), Helicone (proxy analytics), Langfuse (open-source LLM observability), Prometheus + Grafana (metrics and dashboards), Datadog (full-stack), Sentry (errors). Part B explains how to use them.

**Watch out.** Averages hide tail pain. Alert on p95 and p99, and split metrics by model, prompt version, route, and tenant.

## 12.9 CI/CD for AI

**Definition.** CI/CD automates test, evaluation, build, and release. For AI, it must also test prompts, model choice, retrieval settings, and configs.

```mermaid
flowchart LR
    A[Commit code, prompt, or config] --> B[Lint and unit tests with mocked LLM]
    B --> C[Offline evals and eval gate]
    C -->|pass| D[Build image and config bundle]
    C -->|fail| X[Block release]
    D --> E[Staging smoke test with real providers]
    E --> F[Canary with SLO watch]
    F -->|healthy| G[Full rollout]
    F -->|unhealthy| R[Auto rollback]
```

- Unit tests mock the model so they are fast and deterministic.
- Eval tests call real models; cache results by `(prompt version, model, case)` to keep them cheap.
- Validate prompt changes and model changes before deploy.
- Use feature flags to turn a feature off in seconds.
- Blue-green keeps two environments and switches traffic. Canary sends a small slice to the new version and grows it.

**Watch out.** Do not gate on an absolute score alone. Compare the candidate with the current production baseline.

## 12.10 LLM security and safety

**Definition.** LLM security protects the system from malicious input, data leaks, and unsafe actions. Safety protects users from harmful output.

- **Prompt injection defense:** separate system rules from user and retrieved text, label untrusted content, sanitize input, validate output, log suspicious requests, scan uploaded files, limit tool permissions.
- **Content moderation:** pre-screen input and post-screen output with classifiers or moderation APIs. Block categories such as hate, self-harm, sexual content, and violence. Add domain rules.
- **Data privacy:** detect and mask PII before sending data to providers; respect data residency (EU, US, India); use on-premise or in-region deployment for sensitive data; keep audit logs.
- **Least privilege:** the model never gets admin rights. Tools act with the user's permissions and allow-listed arguments.

**Watch out.** A filter on the chat box is not enough. Indirect prompt injection arrives through retrieved documents, web pages, and tool results. See L17 and L28.

---

# Part B — LLMOps production playbook (31 topics)

**What LLMOps is.** LLMOps is the practice of shipping, running, and improving applications built on large language models. You rarely train the model. You operate everything around it: prompts, retrieval, tools, routing, providers, evals, cost, and safety.

Below, each of the 31 topics gets a definition, an explanation, and the key workflow or trade-off.

## L01. LLMOps in one page

**Definition.** LLMOps is the discipline that makes LLM applications reliable, observable, and affordable in production.

**Classic MLOps vs LLMOps:**

| Classic MLOps | LLMOps |
|---|---|
| Trained weights file is the artifact | Prompt + model ID + config is the artifact |
| Features and retraining are the main levers | Prompts, retrieval, routing, and provider choice are the main levers |
| Test with accuracy on a split | Test with eval suites and LLM judges |
| Cost is training compute | Cost is tokens on every request |
| Typical failures: drift, bad labels | Typical failures: hallucination, injection, 429s, silent provider changes |
| Watch features, labels, metrics | Watch traces, cost, quality scores, latency |

**Three rules:**
1. **Version behaviour, not just code.** A prompt or model ID change is a release and needs the same gates.
2. **Measure quality, latency, and cost per request.** Improving one can silently hurt another.
3. **Assume providers fail.** 429s, timeouts, and model retirements are normal.

**The test.** If you cannot answer, "Which prompt, model, and config produced this answer last week, and what did it cost?", you do not have LLMOps yet.

## L02. The LLM app lifecycle

**Definition.** The LLM app lifecycle is a six-stage loop that turns a use case into a measured production system and turns production failures back into test cases.

```mermaid
flowchart LR
    S[1. Scope<br/>task, risk, budget] --> P[2. Prototype<br/>prompt, model, RAG]
    P --> E[3. Evaluate<br/>offline golden set]
    E -->|pass| R[4. Release<br/>gate, canary, flags]
    E -->|fail| I[5. Improve<br/>fix prompt or data]
    R --> O[6. Observe<br/>traces, cost, scores]
    O --> I
    I --> E
    O -. failing traces .-> E
```

| Stage | Exit criterion | Artifact |
|---|---|---|
| Scope | Task, users, risk tier, latency and cost budget agreed | One-page spec with SLOs |
| Prototype | Works on 20–50 hand-picked examples | Prompt v1, model choice |
| Evaluate | Passes quality and safety thresholds | Eval report linked to versions |
| Release | Canary healthy for N hours, no guardrail spike | Release record, flag state |
| Observe | Dashboards and alerts live, traces sampled | Trace store, SLO alerts |
| Improve | Top failure clusters fixed or ticketed | New eval cases, prompt v+1 |

**How it works.** Each stage leaves an artifact the next stage depends on. Production traces become new eval cases. The loop is short: a prompt change can go from idea to 100% of traffic in a day, so gates must be fast and automatic.

**Watch out.** A hot-fix prompt edit in production skips every gate. Name an owner per stage; the weekly review of failing traces needs a calendar slot.

## L03. Reference architecture

**Definition.** A reference architecture is the standard set of components for a production LLM app: a thin API, input guardrails, an orchestrator, a gateway, output guardrails, and observability across all hops.

```mermaid
flowchart TB
    C[Client] --> API[API layer: auth, quotas, streaming]
    API --> IG[Input guardrails: PII, injection, size]
    IG --> O[Stateless orchestrator: prompt, RAG, tools, memory]
    O --> G[AI gateway: route, retry, cache, budget, keys]
    O --> V[(Vector DB)]
    O --> T[Tools / MCP]
    O --> P[Prompt and flag store]
    G --> M1[Anthropic]
    G --> M2[OpenAI / Azure]
    G --> M3[vLLM on own GPUs]
    M1 --> OG[Output guardrails]
    M2 --> OG
    M3 --> OG
    OG --> C
    O -. OTel traces, metrics, logs .-> OB[Observability]
    G -.-> OB
    OG -.-> OB
    subgraph Offline[Offline path]
      EV[Eval suite + CI/CD gates] --> O
      EV --> G
    end
```

**Rules:** Keep the orchestrator stateless so it scales like a web service. Keep provider keys only in the gateway. Retry in exactly one layer; retry logic in both orchestrator and gateway can turn one timeout into nine upstream calls (3 × 3). Draw the diagram for your own system and mark where keys, retries, timeouts, and logs live.

**Buy vs build:** API layer (build thin), guardrails (buy plus custom rules), orchestrator (build or use LangGraph/SDK agents), gateway (buy or OSS such as LiteLLM/Portkey), observability (buy or OSS such as Langfuse/Phoenix).

## L04. Model selection and routing

**Definition.** Model selection chooses a model per task. Routing sends each request to the right model, then uses fallback when a provider fails.

- **Static routing:** map task type to model. Classification → small cheap model. Hard reasoning → frontier model.
- **Cascade:** try the cheap model, validate the answer, and escalate only on failure or low confidence.
- **Fallback chain:** same request goes to the next provider on 429, 5xx, or timeout.

```mermaid
flowchart LR
    Q[Request] --> S[Small / cheap model]
    S --> V{Valid schema?<br/>Confident?}
    V -->|yes, about 80%| R[Return with model ID logged]
    V -->|no| F[Frontier model]
    F --> R2[Return or fallback provider]
```

**How it works.** Pick candidates by quality, cost, latency, context length, and data-residency rules. Measure each candidate on your own eval set. A cascade has one extra risk: escalated requests pay twice and wait longer. Each model in the chain needs its own eval run.

**Example.** An e-commerce search team sent all queries to a frontier model. With task routing and a cascade checked by a JSON schema, 82% of traffic stayed on the small model, cost per 1,000 queries fell from $9.40 to $2.10, and eval pass rate dropped one point.

## L05. LLM and AI gateways

**Definition.** An AI gateway is a reverse proxy for model calls. Apps talk to one endpoint; the gateway holds provider keys and applies routing, retries, fallbacks, caching, budgets, rate limits, and logging.

```mermaid
flowchart LR
    A[Support bot<br/>virtual key] --> G
    B[Search API<br/>virtual key] --> G
    C[Batch jobs<br/>virtual key] --> G
    subgraph G[AI gateway]
      K[Auth and virtual keys] --> R[Routing]
      R --> RL[Retries and rate limits]
      RL --> FB[Fallbacks and budgets]
      FB --> CA[Cache]
      FB --> LG[Guardrails and logs]
    end
    FB --> P1[Anthropic]
    FB --> P2[OpenAI / Azure]
    FB --> P3[Bedrock / Vertex]
    FB --> P4[vLLM in-house]
    P1 -. fallback .-> P2
```

**How it works.** Most gateways expose an OpenAI-compatible API. Apps change `base_url` and use a virtual key. Each team gets its own budget and model allow-list. The gateway emits one trace per call.

**Options:** LiteLLM (open-source proxy), Portkey (gateway plus control plane), Cloudflare AI Gateway, Azure API Management, Kong AI Gateway.

**Example LiteLLM config (short):**

```yaml
model_list:
  - model_name: chat-default
    litellm_params:
      model: anthropic/claude-sonnet-5-5
      api_key: os.environ/ANTHROPIC_API_KEY
  - model_name: chat-fallback
    litellm_params:
      model: azure/gpt-prod
      api_base: os.environ/AZURE_API_BASE
      api_key: os.environ/AZURE_API_KEY
router_settings:
  num_retries: 2
  timeout: 30
  fallbacks: [{"chat-default": ["chat-fallback"]}]
litellm_settings:
  cache: true
```

**Trade-offs:** You gain one place for keys, routing, budgets, and logs. You add a hop (about 2–20 ms) that must be highly available. The common API can hide provider-specific features. You now own another critical service to patch and scale.

## L06. Prompt and config management

**Definition.** Prompt and config management treats every prompt, model ID, temperature, tool list, and output schema as versioned configuration.

**Rules:**
- **Immutable versions:** never edit a published prompt. Create v+1.
- **Labels point to versions:** `production`, `staging`, `tenant-acme`. Promotion and rollback move a label.
- **One bundle:** template + model + parameters + tool schemas + output schema are tested together.
- **Storage:** Git for engineer-owned prompts; a prompt registry (Langfuse, MLflow, PromptLayer) when product owners edit them. Many teams sync the registry to Git for review.
- **Trace every version:** each trace records the prompt version and config.

```mermaid
flowchart LR
    V1[v1] --> V2[v2: add citations] --> V3[v3: tone fix] --> V4[v4: new model ID]
    V4 -. "production label moved" .-> L((production))
    V3 -. rollback .-> L
    L --> APP[App loads config by label]
```

**Rollback is a pointer change.** Example: a travel app let PMs edit prompts in a registry. A v4 prompt swapped the model ID and dropped faithfulness. On-call moved the production label back in four minutes without a deploy, then added the failing case to CI.

**Watch out.** A registry is a runtime dependency. Cache locally and ship a default. If Git and the registry drift, you have two sources of truth.

## L07. Experiment tracking for LLM apps

**Definition.** Experiment tracking records each candidate configuration and its scores so prompt tuning becomes comparable instead of anecdotal.

**Log one run per candidate:** prompt version, model, retrieval settings, dataset version or hash, quality, cost, latency, and artifacts (eval table, sample outputs, traces). MLflow 3 adds GenAI evaluation, tracing, and a prompt registry. W&B Weave traces calls and compares evaluations.

**Example.** A healthcare-docs team kept results in a spreadsheet and could not reproduce its best prompt. After logging runs with dataset hashes, it found that chunk size, not the model, drove quality: run r-43 raised faithfulness from 0.82 to 0.91 at 12% more cost.

**Watch out.** Pin the dataset. A run compared on a different golden set is not a comparison. Log the hash.

## L08. Evals as a release gate

**Definition.** An eval gate is an automatic check that blocks a release when quality, safety, format, latency, or cost regresses.

**Design:**
- **Golden set:** 200–2,000 real, labelled cases, versioned like code. Grow it from production failures.
- **Deterministic checks first:** schema, regex, JSON shape, tool-call shape. Cheap, fast, no judge variance.
- **LLM-as-judge:** for faithfulness and helpfulness. Pin the judge model and prompt; calibrate on human labels.
- **Gate on delta versus production,** not only an absolute score.
- **Budgets are evals too:** p95 latency and cost per 1,000 requests can fail the gate.

```mermaid
flowchart LR
    CAND[Candidate v14<br/>cheaper and faster] --> G{Gate matrix}
    G --> QA[Golden QA faithfulness<br/>min 0.85]
    G --> SF[Safety: 0 critical]
    G --> FMT[Valid JSON<br/>min 99%]
    G --> REG[No regression flips]
    G --> LAT[p95 <= 2.5 s]
    G --> COST[$/1k <= 4.00]
    QA -->|fail| BLOCK
    SF -->|fail| BLOCK
    FMT -->|fail| BLOCK
    REG -->|fail| BLOCK
    LAT -->|pass| PASS
    COST -->|pass| PASS[Promote to canary]
```

```python
# eval_gate.py - exits 1 on regression
import json, sys
THRESHOLDS = {"faithfulness": (">=", 0.85), "schema_valid": (">=", 0.99),
              "critical_safety": ("<=", 0), "p95_s": ("<=", 2.5), "usd_per_1k": ("<=", 4.0)}
cand = json.load(open("eval_candidate.json"))
prod = json.load(open("eval_prod.json"))
fails = []
for key, (op, limit) in THRESHOLDS.items():
    ok = cand[key] >= limit if op == ">=" else cand[key] <= limit
    if not ok:
        fails.append(f"{key}={cand[key]} needs {op} {limit}")
if prod["faithfulness"] - cand["faithfulness"] > 0.02:
    fails.append("faithfulness regressed more than 2 points vs production")
print("\n".join(fails) or "gate: PASS")
sys.exit(1 if fails else 0)
```

**Example.** An insurance claims team wired six suites into CI. In the first month the gate blocked 4 of 23 prompt changes, including a cheaper model that broke JSON output on 3% of claims.

**Trade-offs:** Judges scale to thousands of cases and catch subtle regressions. They drift when the judge changes and cost money per run. Sample on pull requests; run the full suite on merge.

## L09. CI/CD for LLM apps

**Definition.** CI/CD for LLM apps is normal CI/CD plus an eval stage and a slower, metric-watched rollout. It triggers on prompt and config changes too, not only code.

**Pipeline:** lint → unit tests with mocked models → offline evals against production baseline → build immutable image + config bundle → staging smoke test with real providers → canary → full rollout. Every stage can stop the release.

```mermaid
flowchart LR
    A[Commit prompt, code, or config] --> B[Lint + unit tests<br/>1–3 min]
    B --> C[Offline evals<br/>5–15 min]
    C -->|thresholds| D[Build image + config bundle]
    D --> E[Staging smoke + load]
    E -->|pass| F[Canary 5%]
    F -->|SLO healthy| G[Full rollout]
    F -->|unhealthy| R[Auto rollback]
```

**How it works.** Unit tests mock the model so they are fast and deterministic. Evals call real models; cache results by `(prompt version, model, case)`. Path filters let prompt-only changes skip the image build while still running evals and canary.

**Example.** A recruiting platform moved manual Friday prompt edits into this pipeline. Lead time fell from 5 days to 3 hours; change failure rate fell from 22% to 6%.

**Watch out.** Evals are slow and non-deterministic; set tolerances. Use low-budget, scoped provider keys in CI.

## L10. Canary, shadow and feature flags

**Definition.** Progressive delivery exposes a change to a small group before everyone. A shadow sends live traffic to the candidate but never returns its output. A canary returns the candidate's output to a small percentage. A flag turns behaviour on or off without a deploy.

| Method | What happens | Good for | Risk |
|---|---|---|---|
| Shadow | Copy live requests to candidate; compare offline; discard output | High-risk changes | Doubles cost for the copied share; side effects if tools run |
| Canary | 1% → 5% → 25% → 50% → 100% of real traffic, with a hold at each step | Most model and prompt changes | Low-traffic apps need days to learn |
| Feature flag | Target cohorts; instant off | Experiments and kill switches | Flag debt if old flags are never removed |

**Canary workflow:** watch error rate, p95 latency, guardrail triggers, thumbs-down rate, and cost per request against the stable version. Use **sticky bucketing**: hash the user or conversation ID so one chat never switches versions mid-thread. Auto-rollback when a metric crosses its limit.

**Example.** A note-taking app ramped a new summariser. At 5% traffic, JSON errors spiked; the controller rolled back in six minutes. The fixed version ramped to 100% in eight hours with thumbs-down rate flat.

**Pitfall.** Shadow requests must never run side-effecting tools (refunds, emails, tickets). Stub write tools and tag shadow traces so they never count in user metrics.

## L11. Tracing with OpenTelemetry

**Definition.** A trace is the full record of one request. It is made of nested spans: guardrails, retrieval, each model call, and each tool call, with timings, token counts, and prompt version.

**OpenTelemetry (OTel)** is the vendor-neutral standard for traces, metrics, and logs. Use the GenAI semantic conventions so traces are portable. Model spans are named like `chat claude-sonnet-5-5` and carry `gen_ai.*` attributes. The conventions are still developing, so pin instrumentation versions.

```mermaid
sequenceDiagram
    participant U as User
    participant A as API /chat
    participant R as Retrieval
    participant M as Model
    U->>A: POST /chat
    A->>A: input_guardrail (0.05 s)
    A->>R: retrieve (0.6 s)
    R-->>A: top chunks
    A->>M: chat (1.2 s)
    M-->>A: first token at 0.82 s, total 1.8 s
    A->>A: output_guardrail (0.1 s)
    A-->>U: streamed answer (total 2.4 s)
```

**Attributes to record:** `gen_ai.operation.name`, `gen_ai.provider.name`, `gen_ai.request.model`, `gen_ai.response.model`, `gen_ai.usage.input_tokens`, `gen_ai.usage.output_tokens`, `gen_ai.response.finish_reasons`, and your own `app.prompt.version`. Use TTFT (time to first token) to understand streaming responsiveness.

**Example.** A support SaaS saw p95 jump from 2 s to 6 s with no code change. The trace showed time in `rerank`, not the model: a reranker pod was CPU-throttled. Root cause in 12 minutes instead of a day.

**Security.** Message content is opt-in in the conventions. Capture it only after PII redaction (L14).

## L12. Observability platforms

**Definition.** An LLM observability platform stores traces, attaches scores and feedback, and turns them into datasets for evals.

| Platform | Type | Strength | Watch |
|---|---|---|---|
| Langfuse | Open source (MIT core) and cloud | OTel-based SDK, prompts, evals, self-host | You run ClickHouse + Postgres if self-hosted |
| LangSmith | Managed | Strongest with LangGraph; enterprise self-host | SaaS by default |
| Arize Phoenix | Source-available | OpenInference on OTel; strong notebooks | Some features have licence limits |
| Helicone | Open source, proxy-first | Change base URL and calls are logged | Proxy path |
| Datadog LLM Observability | Commercial APM | GenAI spans next to service traces | Cost and plan limits |

**How to choose.** Pick OpenTelemetry first, the platform second. Switching backends becomes an exporter change. Self-hosting keeps data in your region and can be cheaper at high volume, but you run storage, queues, and upgrades.

```bash
export OTEL_SERVICE_NAME=support-bot
export OTEL_EXPORTER_OTLP_PROTOCOL=http/protobuf
export OTEL_EXPORTER_OTLP_ENDPOINT=https://langfuse.internal/api/public/otel
opentelemetry-instrument python -m app.main
```

**Watch out.** Verify plan and licence limits against vendor docs before you commit. Self-hosted 1M traces/day needs real storage planning.

## L13. Key metrics and dashboards

**Definition.** LLM observability needs a small set of metrics that explain user experience, reliability, quality, and cost.

| Metric | Definition | Starting SLO or alert |
|---|---|---|
| TTFT | Request sent to first streamed token | p95 under 1 s for chat; page at 2× for 10 min |
| Output tokens/s | Output tokens ÷ (end − first token) | Alert on −30% vs 7-day baseline |
| End-to-end latency | Request to last token, including tools | p95 under 2.5 s chat, 30 s agents |
| Error / 429 rate | Failed or throttled calls ÷ all calls | Errors under 1%; page if 429s over 2% for 5 min |
| Cost per request | Tokens × price, including retries and judges | Daily alert at 120% of budget |
| Cache hit rate | Exact + prompt cache hits ÷ requests | Track trend; low hit rate means wasted spend |
| Quality / thumbs down | Online judge score or negative feedback share | Alert on falling trend |

**Rules:** Alert on p95 and p99, not averages. Slice every metric by model, prompt version, route, and tenant. Output tokens drive both latency and cost, so longer answers show up in both.

**Example.** A coding assistant only graphed average latency. After adding TTFT, tokens/s, and a 429 panel per model, it found one region throttled at peak. Moving 30% of traffic to a second region cut p95 from 4.1 s to 2.2 s with no model change.

## L14. Logging and PII redaction

**Definition.** PII redaction removes or replaces personal data before logs are written. Prompts and responses are the best debugging data you have and the most sensitive.

**Rules:**
- **Redact before write.** Run detection in the logging path, not in a nightly job after the leak.
- **Layer detectors.** Regex and checksums catch structured IDs (cards, IBANs, API keys). NER catches names, addresses, and places. Neither alone catches everything.
- **Pseudonymise, do not blank.** `<PERSON_1>` keeps a conversation readable for debugging.
- **Keep a token vault** with a short TTL and break-glass access only.
- **Retention by class:** for example, raw data for hours, redacted traces for 90 days, legal hold for incidents.
- **Redact secrets too.** API keys pasted by users are common in developer-tool traces.

```mermaid
flowchart LR
    P[Raw prompt:<br/>name, card, email] --> R[Redactor: regex + checksum + NER + allow-list]
    R --> T[Logged prompt:<br/>PERSON_1, CREDIT_CARD, EMAIL_1]
    R --> V[(Token vault<br/>30-day TTL)]
    T --> S[(Trace store<br/>90-day retention)]
    V -. break-glass only .-> S
```

```python
from presidio_analyzer import AnalyzerEngine
from presidio_anonymizer import AnonymizerEngine
from presidio_anonymizer.entities import OperatorConfig

analyzer, anonymizer = AnalyzerEngine(), AnonymizerEngine()
ENTITIES = ["PERSON", "EMAIL_ADDRESS", "PHONE_NUMBER", "CREDIT_CARD", "IBAN_CODE", "IP_ADDRESS"]

def redact(text: str) -> str:
    hits = analyzer.analyze(text=text, entities=ENTITIES, language="en", score_threshold=0.5)
    return anonymizer.anonymize(
        text=text,
        analyzer_results=hits,
        operators={"DEFAULT": OperatorConfig("replace", {"new_value": "<PII>"}),
                   "CREDIT_CARD": OperatorConfig("mask", {"masking_char": "*", "chars_to_mask": 12, "from_end": False})},
    ).text
```

**Example.** A health-insurance bot logged raw prompts. After adding Presidio and a vault, an audit sample of 5,000 traces found 3 misses, down from 640. **Watch out:** redaction adds 5–40 ms per write; run it asynchronously. False negatives exist, so sample and audit monthly.

## L15. Quality and drift monitoring

**Definition.** Drift is a change in inputs, data, or model behaviour that degrades quality without any deploy. Quality and drift monitoring catches it early.

**How it works.**
- Run online judges on 1–10% of live traces with the same judges used offline.
- Run cheap checks on 100%: schema validity, refusal rate, empty retrieval rate, answer length.
- Track **leading signals**: input drift (weekly embedding centroid shift), topic mix (new cluster above 5% of traffic), retrieval health (top-1 similarity down, empty results up), and model change (any new `gen_ai.response.model` value).
- Track **lagging signals**: online judge score and thumbs-down rate.

```mermaid
flowchart LR
    T[Live traces] --> C[Cheap checks on 100%:<br/>schema, refusal, empty retrieval]
    T --> S[Sample 1–10%] --> J[Async LLM judge] --> Q[Quality score]
    T --> E[Embed weekly] --> D[Centroid and topic cluster drift]
    T --> R[Retrieval top-1 score] --> H[Retrieval health]
    D -->|new cluster or shift| A[Alert]
    H -->|down 10% vs baseline| A
    Q -->|trend down| A
```

**Example.** An HR assistant's faithfulness fell from 0.86 to 0.72 over two weeks. Topic clustering showed 18% of questions were about a new parental-leave policy that was never indexed. Re-indexing restored 0.84 in a day. **Watch out:** judge scores are noisy; alert on weekly trends, not single points.

## L16. User feedback loops

**Definition.** A feedback loop captures explicit and implicit signals from users, joins them to the trace, and turns failure clusters into eval cases and fixes.

**Explicit signals:** thumbs up/down, stars, comments. They are rare (often under 2% of turns) and skew negative.
**Implicit signals:** retries, rephrasing, copying, editing a draft, abandoning, escalating to a human. They cover far more traffic.

```mermaid
flowchart LR
    U[User reads answer] --> E[Explicit: thumbs, stars, comment]
    U --> I[Implicit: copy, edit, retry, abandon]
    U --> O[Outcome: ticket closed, escalated]
    E --> F[(Feedback store<br/>joined on trace_id)]
    I --> F
    O --> F
    F --> W[Weekly triage: cluster, label, rank]
    W --> C[New eval cases]
    W --> X[Prompt or data fix]
    C --> G[CI gate]
    X --> G
    G --> U
```

**Example.** A sales-email tool tracked edit distance on drafts. Drafts with over 40% edits clustered around one industry with the wrong tone. A prompt fix and 60 new eval cases cut heavy edits from 31% to 12% in three weeks.

**Watch out.** The trace ID must travel to the client so feedback joins the exact prompt, context, and model that produced the answer. Edit distance can also reflect style preference, not only errors.

## L17. Guardrails

**Definition.** Guardrails are checks around the model: on input, on output, and on every action the model triggers. They turn an unpredictable component into one with enforced limits.

```mermaid
flowchart LR
    U[User input] --> I[Input checks:<br/>size, rate, injection, PII, topic]
    I --> M[Model + system prompt + tool schemas]
    M --> O[Output checks:<br/>schema, grounding, toxicity, PII leak, policy]
    O --> A[Action checks:<br/>tool allow-list, argument validation, approvals, spend limits]
    A --> W[Real world: refunds, emails, DB writes]
    I -. block or rewrite .-> L[Log reason]
    O -. block or fall back .-> L
    A -. escalate .-> H[Human approval]
```

**Rules:** Put the strongest checks where the damage is. Actions (refunds, emails, database writes) need deterministic allow-lists and approvals, not another LLM's opinion. Use fast classifiers on input (Llama Guard, Prompt Guard, cloud content filters) and schema validation on every structured output.

**Example.** A retail returns bot could issue refunds through a tool. A red-team prompt got it to refund an ineligible order. The team added argument validation against the order system and human approval above $200. Unauthorised refunds dropped to zero over six months, at about 40 ms median overhead.

**Repair pattern:** validate structured output. On failure, give the model its validation errors and allow one repair pass. Then give up and return a safe fallback.

**Watch out.** Each LLM-based check adds 50–300 ms and can block valid requests. Classifiers miss novel injections, so assume some will pass.

## L18. Timeouts, retries and circuit breakers

**Definition.** A timeout caps how long a call may take. A retry repeats a failed call when it may succeed. A circuit breaker stops calling a broken dependency so it can recover.

**Timeouts:** set connect/first-byte (5–10 s), total call, and stream idle timeout between chunks (about 20 s) so a stalled stream fails fast. **Retry only transient errors:** 408, 429, 500, 502, 503, 504, 529, and network resets. Never retry 400 or 401. Use exponential backoff with jitter, max 2–3 attempts, and honour `Retry-After`. Cap retries at about 10% of traffic.

**Circuit breaker states:**
- **Closed:** calls flow normally.
- **Open:** fail fast after N failures in a window (for example 5 failures in 30 s).
- **Half-open:** after a cool-down, allow one probe. Success closes it; failure opens it again.

```mermaid
stateDiagram-v2
    [*] --> Closed
    Closed --> Open: 5 failures in 30 s
    Open --> HalfOpen: after 30 s
    HalfOpen --> Closed: probe succeeds
    HalfOpen --> Open: probe fails
```

**Example.** A document pipeline retried every error five times with no jitter. During a provider brownout, retries synced and amplified load six times. Capped retries, jitter, and a breaker with fallback turned a 3-hour backlog into a 9-minute blip.

**Watch out.** Retry in one layer only. Do not retry non-idempotent tool calls (payments, refunds, ticket creation) blindly.

## L19. Rate limits and provider failover

**Definition.** Providers limit requests and tokens per minute, per model and region. Rate limiting shapes your own traffic; failover sends work to another provider or region when a limit is hit.

**Limits are usually RPM, input TPM, and output TPM. The tightest one wins.** Read rate-limit headers on every response and throttle client-side before getting a 429. Give each tenant its own token bucket so one noisy customer cannot starve others. Move batch work to the provider's batch API (often cheaper, separate limits).

```mermaid
sequenceDiagram
    participant A as App
    participant G as Gateway
    participant P1 as Provider A
    participant P2 as Provider B
    A->>G: POST /chat (tenant=acme)
    G->>P1: messages.create
    P1-->>G: 429 retry-after: 2
    Note over G: tenant bucket empty, skip wait
    G->>P2: same request, mapped model
    P2-->>G: 200 stream
    G-->>A: 200 + x-served-by: B
```

**How a token bucket works.** A tenant has a bucket of `tpm` tokens. Tokens refill at `tpm / 60` per second up to the cap. Before a call, take the estimated token count. If not enough tokens and wait is too long, return 429 or fail over.

**Example.** A legal research app hit TPM limits every Monday at 9 a.m. Per-tenant buckets, batch summaries, and failover to the same model family in another region cut user-facing 429s from 4.8% to 0.1%.

**Watch out.** Cross-vendor fallback changes behaviour; eval it. Data-residency rules may forbid some regions. Match model families where possible to keep quality.

## L20. Caching

**Definition.** Caching reuses work to cut latency and cost. LLMOps has three layers: exact response cache, semantic cache, and provider-side prompt cache.

| Layer | Key | Hit latency | Safe? | Use when |
|---|---|---|---|---|
| Exact | Hash of normalised prompt + model + params | About 1 ms | Safe by construction | Repeats, FAQs, batch reruns, evals |
| Semantic | Embedding similarity above a threshold | About 20 ms | Risky; can return a confidently wrong answer | High-volume repetitive questions, after review |
| Prompt cache | Provider reuses a processed prefix | TTFT drops 50–80% on the shared prefix | Safe; still calls the model | Long system prompt, tools, documents, agent loops |

**Prompt cache order:** put static content first: tools → system prompt → documents → the user turn. Anything that changes per request (timestamps, user names, retrieved chunks) placed before the static prefix breaks caching.

**Example.** A contract-review tool sent a 40k-token playbook with every question. Marking it as a cached prefix and putting it first cut input cost 72% and TTFT from 3.8 s to 1.1 s. It rejected a semantic cache because near-identical clauses differ legally.

**Watch out.** Never cache across tenants. Do not semantically cache personalised or time-sensitive replies.

## L21. Cost management and FinOps

**Definition.** LLM FinOps is the practice of attributing token cost to the request, tenant, feature, and prompt version, then controlling it with budgets and engineering choices.

**How it works.**
- **Attribute at the call site:** tag each call with tenant, feature, prompt version, and model. Compute cost from usage, including retries, judges, and embeddings.
- **Remember output tokens cost 3–5× input** on many price lists. Cap `max_tokens`; ask for concise formats.
- **Levers in order:** caching → routing to smaller models → shorter context → batch API → self-hosting.
- **Budgets:** soft alert at 80%, degrade to a smaller model at 100%, hard stop only for abuse.
- Keep a real-time per-request ledger; provider invoices arrive days late.

```mermaid
flowchart LR
    C[LLM call] --> T[Tag: tenant, feature, prompt version, model]
    T --> U[Usage: in, out, cached tokens]
    U --> L[(Cost ledger)]
    L --> D[Dashboard by tenant and feature]
    L --> B{Budget check}
    B -->|under 80%| OK[Continue]
    B -->|80–99%| A[Alert]
    B -->|100%+| G[Downgrade model or block abuse]
```

**Example.** A multi-tenant analytics SaaS found one tenant's agent workflow was 38% of the monthly bill. Per-tenant attribution, a step cap, and downgrade-on-budget cut spend 29% and fed a new usage-based pricing tier.

**Watch out.** Price tables drift; load them from config. Hard caps mid-conversation feel broken to users.

## L22. Self-hosted inference engines

**Definition.** An inference engine runs open-weight models on your own GPUs and exposes an API. It decides your throughput, latency, and cost per token.

| Engine | Strength | Weakness | Pick when |
|---|---|---|---|
| vLLM | PagedAttention, continuous batching, prefix caching, OpenAI-compatible, broad hardware support | You operate GPUs | Safe default for a multi-user API |
| SGLang | RadixAttention reuses shared prefixes; strong for agents and RAG | Smaller ecosystem than vLLM | Prefix-heavy, multi-turn workloads |
| TGI | Hugging Face production server | In maintenance mode since Dec 2025 | Existing deployments only |
| Ollama / llama.cpp | Quantized GGUF on CPU or one GPU; easy | Not built for many users | Laptop, edge, development |

```bash
# Serve an open model with vLLM on 2 GPUs; any OpenAI SDK can call it.
vllm serve meta-llama/Llama-3.3-70B-Instruct \
  --tensor-parallel-size 2 --max-model-len 16384 \
  --gpu-memory-utilization 0.90 --max-num-seqs 128 \
  --enable-prefix-caching --port 8000
```

**Self-host when:** data must stay in your network, steady utilisation is high, and you need version or latency control. **Stay on an API when:** usage is spiky or low, you lack GPU ops staff, or frontier quality is needed.

**Example.** A logistics company paid $48k/month for document extraction on a fine-tuned 8B model. vLLM on two L40S nodes with FP8 weights served the same traffic at $11k/month including ops time, with p95 under 900 ms.

**Watch out.** GPUs cost money while idle. You own upgrades, security patches, and on-call. Pin the engine image version and upgrade through the eval gate.

## L23. Batching, KV cache and quantization

**Definition.** Three levers set self-hosted throughput: batching (how many requests share each GPU step), KV cache (memory for past tokens), and quantization (bytes per weight).

- **Continuous batching:** add and remove sequences every step instead of waiting for a full batch. Static batching leaves the GPU idle while a long request finishes.
- **KV cache:** each active token stores keys and values for every layer. It usually limits concurrency, not compute.
- **Quantization:** FP8 weights halve memory versus FP16 with near-lossless quality on recent GPUs. INT4 (AWQ, GPTQ) quarters it but needs an eval run.
- Decoding is memory-bandwidth bound, so one request at a time wastes the GPU.

```mermaid
flowchart LR
    R1[Request 1] --> Q[Queue]
    R2[Request 2] --> Q
    R3[Request 3] --> Q
    Q --> B[Continuous batcher]
    B --> GPU[GPU step: weights + KV cache]
    GPU --> O[Streamed tokens]
    W[Weights in FP8 or INT4] --> GPU
    K[Free VRAM for KV cache] --> GPU
```

**KV cache budget (rough):**

```python
def kv_bytes_per_token(layers: int, kv_heads: int, head_dim: int, dtype_bytes: int = 2) -> int:
    return 2 * layers * kv_heads * head_dim * dtype_bytes  # 2 = keys + values

per_tok = kv_bytes_per_token(layers=80, kv_heads=8, head_dim=128)  # 0.33 MB/token
free_gb = 0.90 * 160 - 70  # 2 x 80 GB GPUs, FP8 weights
max_tokens = free_gb * 1e9 / per_tok
print(f"{max_tokens:,.0f} KV tokens, about {max_tokens / 8192:.0f} sequences at 8k")
```

**Knobs to start with:** `--gpu-memory-utilization 0.90`, `--max-model-len` set to what traffic needs, `--max-num-seqs 128–256`, `--kv-cache-dtype fp8` on supported GPUs after evals, `--enable-prefix-caching` on for chat, RAG, and agents.

**Example.** A chat product ran a 70B model in FP16 on 4 GPUs at 22 concurrent users per replica. FP8 weights and FP8 KV cache on 2 GPUs, plus prefix caching, served 64 users per replica at half the GPUs; eval scores moved 0.4 points.

**Watch out.** Quantization can hurt reasoning and code. Re-run evals for every new quantized build.

## L24. GPU sizing and autoscaling

**Definition.** GPU sizing picks the number and type of GPUs that fit weights plus KV cache and meet the latency SLO. Autoscaling adds or removes replicas as load changes.

**Size from memory first:** weights + KV cache for target concurrency + about 10% overhead must fit. Pick the fewest GPUs that do (tensor parallel within a node). Then **measure real capacity at the SLO:** load-test until TTFT p95 breaks. That request rate is one replica.

**Scale on queue depth or KV usage, not GPU utilisation.** GPU util reads near 100% whenever it is loaded, so it tells you little. Cold starts take minutes: cache weights on local NVMe or a node-local volume, keep a warm floor, and scale out ahead of known peaks.

```mermaid
flowchart TB
    A[Load rises] --> Q[Queue depth rises]
    Q --> K{KEDA: queue > 8 per replica?}
    K -->|yes| S[Add replica, but wait 3–8 min cold start]
    K -->|no| W[Stay at current replicas]
    S --> L[Warm floor of 2 absorbs first minutes]
    L --> T[Watch TTFT p95]
    T -->|SLO safe| W
    T -->|SLO breach| K
```

**KEDA ScaledObject (shape):**

```yaml
apiVersion: keda.sh/v1alpha1
kind: ScaledObject
metadata: {name: llama-70b}
spec:
  scaleTargetRef: {name: llama-70b}
  minReplicaCount: 2       # warm floor
  maxReplicaCount: 8
  cooldownPeriod: 900      # scale in slowly
  triggers:
    - type: prometheus
      metadata:
        serverAddress: http://prometheus.monitoring:9090
        query: sum(vllm:num_requests_waiting{model_name="llama-70b"})
        threshold: "8"
```

**Example.** An ed-tech platform scaled on GPU utilisation and overshot to 14 replicas overnight. Scaling on queue depth with a floor of 2 and cached weights cut GPU hours 37% and kept TTFT p95 under 1 s at peak. **Watch out:** GPU quota limits how far you can scale, and spikes faster than cold start must queue or fail over to an API.

## L25. Kubernetes and KServe

**Definition.** Kubernetes is the standard substrate for self-hosted models: GPU node pools, declarative deployments, and autoscaling. KServe adds a model-serving layer so a model is one resource, not a pile of YAML.

**How it works.** Run GPUs in dedicated, tainted node pools with the NVIDIA GPU Operator. A KServe `InferenceService` wraps a runtime (vLLM via the Hugging Face runtime) with health checks, canary traffic split, and scaling. An inference-aware gateway (Gateway API Inference Extension, llm-d) routes on queue depth and prefix-cache hits instead of round robin.

```mermaid
flowchart LR
    C[Clients] --> G[Inference gateway<br/>routes by model, prefix, load]
    G --> I[InferenceService: llama-70b]
    subgraph K[Kubernetes cluster]
      I --> P1[Pod: vLLM<br/>2 x GPU]
      I --> P2[Pod: vLLM<br/>2 x GPU]
      P1 --> MC[(Model cache on NVMe or PVC)]
      P2 --> MC
      P1 --> PR[Prometheus: vllm metrics]
      P1 --> OT[OTel collector]
    end
    OS[(Object store)] -->|weights pulled once| MC
```

```yaml
apiVersion: serving.kserve.io/v1beta1
kind: InferenceService
metadata: {name: llama-8b, namespace: llm}
spec:
  predictor:
    minReplicas: 1
    canaryTrafficPercent: 10       # new model version gets 10%
    model:
      modelFormat: {name: huggingface}
      storageUri: hf://meta-llama/Llama-3.1-8B-Instruct
      args: ["--model_name=llama-8b", "--max-model-len=8192"]
      resources:
        limits: {nvidia.com/gpu: "1", memory: 48Gi}
```

**Example.** A telecom ran six fine-tuned models as hand-written Deployments. KServe with a shared vLLM runtime and canary splits made upgrades a one-line PR; release time fell from 2 days to 40 minutes.

**Watch out.** Pre-pull weights into a node-local cache. Downloading 140 GB on every pod start is most of the cold start. K8s + KServe takes real platform effort to run well.

## L26. Managed model platforms

**Definition.** Managed model platforms serve many vendors' models inside your cloud account with its IAM, networking, billing, and compliance controls. Examples: Amazon Bedrock, Google Vertex AI, Azure AI Foundry.

**Why teams pick them:** private networking, existing cloud contracts and commits, IAM instead of API keys, regional data residency, one bill, and built-in guardrails. **Capacity:** on-demand is throttled; provisioned throughput reserves capacity for steady load. **Trade-off:** new models and features can arrive later than on the vendor's own API.

```mermaid
flowchart TD
    Q[Need a hosted model] --> D{Data must stay in my cloud?}
    D -->|no hard constraint| API[Provider API direct<br/>newest models first; gateway for failover]
    D -->|yes| C{Which cloud?}
    C -->|AWS| B[Bedrock: Claude, Llama, Nova, Mistral]
    C -->|GCP| V[Vertex AI: Gemini, Claude, Model Garden]
    C -->|Azure| F[AI Foundry: OpenAI models, Claude, open models]
    B --> G[One gateway in front]
    V --> G
    F --> G
    API --> G
```

**Example.** A European insurer needed EU data residency and already had an AWS commit. It served Claude through Bedrock in an EU region behind PrivateLink and kept a gateway fallback to a second region. Security review closed in two weeks instead of a quarter.

**Watch out.** Platform model IDs are dated snapshots with retirement dates. Track them in a model inventory and migrate through the eval gate before the cut-off.

## L27. Data and vector store operations

**Definition.** Vector store operations keep the retrieval index fresh, consistent, versioned, and delete-safe.

**Rules:**
- **Incremental sync** for document edits and additions: upsert and delete by doc ID and content hash.
- **Full rebuild** when the embedding model, chunking, or schema changes.
- **Never mix embedding models in one index.** Vectors from different models are not comparable.
- **Versioned collections + alias:** build the new index beside the old one, evaluate it, shadow queries, then swap the alias.
- **Freshness SLO:** source change to searchable time.
- **Deletes are compliance:** a right-to-erasure request must reach chunks, caches, and backups.

```mermaid
flowchart LR
    A[New index docs_v42] --> B[Build and backfill]
    B --> C[Evaluate recall@10 vs golden set]
    C -->|pass| D[Shadow live queries]
    D --> E{Alias swap<br/>docs_live: v41 to v42}
    E --> F[Keep v41 for 7 days]
    F --> G[Drop v41]
    C -->|fail| X[Do not promote]
    O[docs_v41 blue<br/>serving live] -.drain.-> E
```

**Example.** A developer-docs search team upgraded the embedding model in place. Recall dropped for a day while old and new vectors mixed. They moved to versioned collections with an alias. The next upgrade raised recall@10 from 0.71 to 0.83 with zero downtime.

**Watch out.** During a build, new writes must go to both old and new indexes. Versioned builds double storage and embedding cost for a short time.

## L28. Security and governance

**Definition.** Security controls protect the app from attacks and leaks. Governance controls make behaviour auditable, explainable, and compliant with policy.

**Security controls:**
- Secrets only in the gateway, from a vault; short-lived, rotated, scoped per team.
- Least privilege for tools: the agent acts with the user's rights, never an admin's.
- Egress control: agents reach only allow-listed hosts.
- Supply chain: pin model weights by hash; scan containers.
- Never let model output pick credentials, hosts, or raw SQL. Tools take typed arguments; the server builds the query.

**Governance controls:**
- Append-only audit log of who changed prompts, models, flags, tools, and data. Keep it 1+ years.
- Model inventory: every use case, model, owner, risk tier, and data class.
- Transparency: tell users they are talking to AI; label generated media.
- Human oversight for consequential decisions (credit, hiring, health).

```python
import json, time, uuid

def audit(actor: str, action: str, target: str, before: dict | None, after: dict | None) -> None:
    # Append-only record; send to a WORM bucket or SIEM, not the app database.
    event = {"id": str(uuid.uuid4()), "ts": time.time(), "actor": actor,
             "action": action, "target": target, "before": before, "after": after}
    audit_sink.write(json.dumps(event))

audit("j.rao@corp", "prompt.label.move", "support-bot/production", {"version": 12}, {"version": 13})
```

**EU AI Act phases (not legal advice):** prohibited uses and AI literacy from Feb 2025; general-purpose model duties from Aug 2025; transparency duties from Aug 2026; high-risk Annex III from Dec 2027; high-risk in regulated products from Aug 2028. Confirm the final published text for your case. Risk tiering depends on the use case, not the model.

## L29. Incident response and runbooks

**Definition.** Incident response is the process for detecting, containing, and fixing a production problem. A runbook is the step-by-step guide on-call follows for one failure mode.

**LLM incidents look different.** The service can be "up" while answers are wrong, slow, expensive, or unsafe. Severity must cover quality and safety, not only availability. A viral jailbreak or a wrong refund-policy answer can be Sev-1.

**Loop:** Detect → Triage → Mitigate → Resolve → Learn. Mitigate first with pre-built levers: kill switch, label rollback, provider shift, safe-mode prompt, rate limit. Then debug from traces.

```mermaid
flowchart LR
    D[Detect:<br/>alert or report] --> T[Triage:<br/>scope, severity, recent changes]
    T --> M[Mitigate:<br/>flag, rollback, fallback, safe mode]
    M --> R[Resolve:<br/>fix root cause]
    R --> L[Learn:<br/>postmortem, new eval, new alert]
    L -.-> D
```

| Symptom | First check | Mitigation lever |
|---|---|---|
| 429s or 5xx spike | Gateway errors by provider and region | Shift traffic, fallback model, pause batch |
| Latency p95 breach | Trace waterfall: model, retrieval, or tool? | Smaller model, cap `max_tokens`, scale |
| Quality drop, no deploy | `gen_ai.response.model`, index freshness | Pin model snapshot, roll back label |
| Cost spike | Spend by tenant, feature, prompt version | Budget downgrade, step caps, block abuser |
| Unsafe or leaked output | Guardrail logs, offending traces | Safe-mode prompt, disable tool, notify |
| Injection campaign | Input classifier hits by source | Block source, strip untrusted context |

**Runbook shape:** alert name, owner, diagnose steps, mitigate steps, verify condition. Example: for `llm_429_rate_high`, diagnose provider and region, set `region-b` weight to 0.8, pause batch jobs, fall back if still red after 10 minutes, verify 429s under 0.5% and TTFT p95 within SLO for 15 minutes.

**Watch out.** Run a game day each quarter: inject 429s, a bad prompt version, and a silent model change in staging, then time mitigation.

## L30. Agent operations

**Definition.** Agent operations (AgentOps) is LLMOps for agents. An agent calls models and tools in a loop, so one request can become fifty calls. You need per-run budgets, loop detection, tool permissions, and step-level traces.

**Controls:**
- **Budgets per run:** max steps, tokens, dollars, and wall-clock time. Stop gracefully with a partial answer.
- **Loop detection:** the same tool with the same arguments three times is a bug, not persistence.
- **Tool tiers:** read tools run freely; write tools need validation; irreversible tools need a human.
- **Evaluate trajectories, not only final answers.** Version the toolset; a renamed or changed tool is a behaviour change.
- **Trace every step:** plan, model call, tool call, observation, approval, answer.

```mermaid
flowchart TB
    U[User goal] --> R[Agent run: max 25 steps, $0.50, 120 s]
    R --> P[Plan: LLM 0.9 s]
    P --> S[search_kb: 0.3 s]
    S --> T[Reason: LLM 1.4 s]
    T --> O[get_order: 0.2 s]
    O --> W[refund write tool -> needs approval]
    W --> A[Answer: LLM 1.1 s]
    R -. same tool + args 3x .-> STOP[Stop: loop detected]
    R -. budget exceeded .-> PARTIAL[Return partial answer]
```

```python
from dataclasses import dataclass, field
from collections import Counter

class BudgetExceeded(Exception):
    pass

@dataclass
class RunBudget:
    max_steps: int = 25
    max_usd: float = 0.50
    steps: int = 0
    usd: float = 0.0
    calls: Counter = field(default_factory=Counter)

    def charge(self, tool: str, args_key: str, usd: float) -> None:
        self.steps += 1
        self.usd += usd
        self.calls[(tool, args_key)] += 1
        if self.steps > self.max_steps or self.usd > self.max_usd:
            raise BudgetExceeded(f"steps={self.steps} usd={self.usd:.2f}")
        if self.calls[(tool, args_key)] >= 3:
            raise BudgetExceeded(f"loop: {tool} called 3x with same args")
```

**Example.** An IT-helpdesk agent looped on a flaky directory API and burned up to $9 per ticket. Step and cost budgets, repeat-call detection, and a retry-safe tool wrapper cut p99 cost per ticket from $9.10 to $0.42.

**Watch out.** Tight limits can cut off legitimately long tasks. Tune limits per task type from traces.

## L31. Maturity model and quick reference

**Definition.** The maturity model is a five-level ladder for deciding what to build next. Climb one level at a time; each level makes the next cheaper.

| Level | Name | What exists |
|---|---|---|
| 1 | Ad hoc | Notebook demo, keys in code |
| 2 | Repeatable | Versioned prompts, basic logging |
| 3 | Measured | Traces, eval gate, cost per request |
| 4 | Managed | Gateway, canary, SLOs, budgets |
| 5 | Optimised | Smart routing, caching, feedback loop |

Level 3 is the minimum for customer-facing production. Most teams reach it before their first serious incident, or right after it.

**Defaults to start from:**

| Area | Default |
|---|---|
| Gateway | All provider keys in one gateway; virtual key per team; fallback per model |
| Timeouts | Connect 5 s; total 60 s; stream idle 20 s; 2 retries with jitter in one layer |
| Latency SLOs | Chat TTFT p95 under 1 s, end-to-end p95 under 2.5 s; agents end-to-end p95 under 30 s |
| Eval gate | Golden set 200+ cases; block on −2 points vs production; 0 critical safety fails |
| Rollout | Canary 1, 5, 25, 50, 100% with holds; sticky by conversation; kill switch |
| Online quality | Judge 1–10% of traces; cheap checks on 100%; weekly triage |
| Caching | Static prefix first; exact cache for repeats; semantic only with review |
| Budgets | Alert 80%, downgrade 100% per tenant; agent runs cap steps and dollars |
| Logging | Redact before write; 90-day traces; audit log 1+ year |
| Self-host | vLLM: `gpu-memory-utilization 0.90`, prefix caching on, scale on queue |

### Launch checklist

Tick every box before real users depend on your LLM app.

- **Release:** prompts versioned; eval gate in CI; canary + kill switch; rollback practised.
- **Observability:** OTel traces on every call; TTFT, p95, cost tracked; PII redacted in logs; quality scores sampled.
- **Reliability and cost:** timeouts on every call; fallback provider tested; per-tenant budgets; caching measured.
- **Security and ops:** keys only in gateway; audit log retained; runbooks for top five failures; on-call owns SLOs.

**Rule of thumb.** Every change to behaviour is a release, every request has a cost, and every answer has a trace. Build those three habits and the rest follows.

---

# Projects

- 🟢 **Dockerize an AI API** – FastAPI + OpenAI, health check, structured logs, env vars, deploy to Railway/Render/AWS.
- 🟡 **LLMOps Monitoring Dashboard** – instrument your API with Langfuse or Helicone; track tokens, latency, errors, cost per user; add alert rules.
- 🔴 **Production AI Platform on Kubernetes** – gateway, router, proxy, monitoring, HPA, CI/CD, Prometheus, Grafana, Langfuse.

## Check yourself

1. What is the difference between shadow, canary, and A/B deployment?
2. What does HPA scale on, and why is queue depth often better than GPU utilisation for LLM pods?
3. Name four LLM metrics worth alerting on, and the SLO you would start with.
4. Why must prompt changes go through CI like code?
5. Where do you redact PII, and why not after logging?
6. What are the three cache layers, and which one can return a confidently wrong answer?
7. What do the three circuit-breaker states do?
8. Why must retries live in one layer only?
9. Explain the lifecycle loop. Which stage feeds failing traces back into evals?
10. At which maturity level is a customer-facing production app safe to run?
