# Topic Coverage Map

This map answers one question: **is every topic in the 17-phase roadmap and the 31 LLMOps production topics explained somewhere in this guide?**

Coverage was checked on **16 December 2026**.

**Result:** all 111 numbered roadmap sections (1.1–17.6), the 3 Phase 0 orientation topics, the Capstone, and all 31 LLMOps production topics are present. Each phase file has definitions, detailed explanations, pitfalls, and at least one workflow diagram. Phase 12 has all 31 LLMOps production topics in Part B.

## What this pass fixed

- **Added explicit definitions.** Every phase now has a "Definition in one line" and a definition for each numbered topic, followed by an explanation, example, or workflow.
- **Added diagrams.** There are **72 Mermaid workflow diagrams** across the guide: architecture, pipelines, loops, state machines, sequence diagrams, and entity relationships.
- **Added an animated companion.** [visual-lab.html](visual-lab.html) has five playable flows: RAG, gateway and fallback, agent loop, LLMOps lifecycle, and canary rollout.
- **Filled the LLMOps gap.** Phase 12 has **Part A (12.1–12.10)** plus **Part B (L01–L31)** with 25 diagrams, code, metrics, and trade-offs.
- **Kept two often-missed sections in full:**
  - **7.6** covers a *multi-LLM gateway platform*.
  - **9.5** covers *Agentic AI for research agents*: autonomy, goal-directedness, persistence, adaptability, and a research-agent example.
- **Kept one technical correction:** pgvector's real operators are `<=>` (cosine distance), `<->` (L2 distance), and `<#>` (negative inner product). Some guides swap two of these labels; Phase 14 uses the correct operators.

## Roadmap coverage (phases 0–17 + Capstone)

| Phase | Roadmap topics | File | Diagrams | Animated lab |
|---|---|---|---|---|
| 0 | What is an AI Engineer; AI Engineer vs ML Engineer; Market demand 2026 | [00-mindset.md](00-mindset.md) | 1: feature shipping workflow | — |
| 1 | 1.1 Python fundamentals → 1.12 Async Python (12 topics) | [01-python.md](01-python.md) | 2: AI data flow; async gather sequence | — |
| 2 | 2.1 Linear algebra → 2.5 Information theory (5 topics) | [02-math.md](02-math.md) | 3: math map; gradients; chain rule | — |
| 3 | 3.1 Core ML concepts → 3.6 Scikit-learn (6 topics) | [03-machine-learning.md](03-machine-learning.md) | 2: ML workflow; decision tree | — |
| 4 | 4.1 Neural network basics → 4.7 Transfer learning (7 topics) | [04-deep-learning.md](04-deep-learning.md) | 2: training loop; CNN pipeline | — |
| 5 | 5.1 Text preprocessing → 5.9 Python libraries (9 topics) | [05-nlp-transformers.md](05-nlp-transformers.md) | 2: NLP pipeline; transformer block | — |
| 6 | 6.1 LLM fundamentals → 6.5 Secure integration (5 topics) | [06-llm-engineering.md](06-llm-engineering.md) | 3: request path; prompt assembly; streaming sequence | Gateway, RAG |
| 7 | 7.1 Why multi-LLM → 7.6 Multi-LLM gateway platform (6 topics) | [07-multi-llm-orchestration.md](07-multi-llm-orchestration.md) | 4: orchestration map; fallback chain; MCP; gateway platform | Gateway |
| 8 | 8.1 Why RAG → 8.6 Production RAG (6 topics) | [08-rag-vector-db.md](08-rag-vector-db.md) | 1: ingestion + query pipeline | RAG |
| 9 | 9.1 What is an agent → 9.5 Agentic AI for research agents (5 topics) | [09-ai-agents.md](09-ai-agents.md) | 2: agent loop; research-agent flow | Agent |
| 10 | 10.1 When to fine-tune → 10.6 Evaluation (6 topics) | [10-fine-tuning.md](10-fine-tuning.md) | 2: RAG vs fine-tune decision tree; LoRA | — |
| 11 | 11.1 VAE → 11.7 Video AI (7 topics) | [11-generative-ai.md](11-generative-ai.md) | 4: generative map; GAN; diffusion; voice pipeline | — |
| 12 | 12.1 Data management → 12.10 LLM security (10 topics) **+ LLMOps L01–L31 (31 topics)** | [12-mlops-llmops.md](12-mlops-llmops.md) | 25: architecture, lifecycle, gateways, eval gate, CI/CD, traces, redaction, guardrails, breaker, failover, caching, FinOps, serving, autoscaling, KServe, vector ops, incidents, agents, and more | Lifecycle, Canary, Gateway, Agent, RAG |
| 13 | 13.1 Design framework → 13.6 Cost-aware architecture (6 topics) | [13-system-design.md](13-system-design.md) | 8: framework + five classic designs + cost flow | — |
| 14 | 14.1 Core SQL → 14.5 NoSQL (5 topics) | [14-sql-databases.md](14-sql-databases.md) | 3: query engine; window function; schema ER diagram | — |
| 15 | 15.1 Quantization → 15.5 Serving engines (5 topics) | [15-quantization-optimization.md](15-quantization-optimization.md) | 2: optimization pipeline; continuous batching | — |
| 16 | 16.1 RL fundamentals → 16.5 Multi-agent RL (5 topics) | [16-reinforcement-learning.md](16-reinforcement-learning.md) | 2: agent–environment loop; RLHF vs DPO | — |
| 17 | 17.1 Safety fundamentals → 17.6 Responsible AI in production (6 topics) | [17-ethics-safety-governance.md](17-ethics-safety-governance.md) | 2: defense-in-depth; privacy lifecycle | — |
| Capstone | 8 core components, stack, build order, definition of done | [capstone.md](capstone.md) | 2: platform architecture; build order | All five |

Project lists and "Check yourself" questions are at the end of every phase file. Phase 17 has no projects in the roadmap, so its three practice projects are marked as additions.

## LLMOps production coverage (Phase 12, Part B)

All 31 LLMOps production topics are in [12-mlops-llmops.md](12-mlops-llmops.md#part-b--llmops-production-playbook-31-topics). Each section has a definition, how it works, and key pitfalls or trade-offs.

| # | Topic | What the guide explains | Diagram or animation |
|---|---|---|---|
| L01 | [LLMOps in one page](12-mlops-llmops.md#l01-llmops-in-one-page) | Definition, classic MLOps vs LLMOps table, three rules, the "last week's answer" test | — |
| L02 | [LLM app lifecycle](12-mlops-llmops.md#l02-the-llm-app-lifecycle) | Six stages, exit criteria, artifacts, owner per stage | Lifecycle loop; Lab: lifecycle |
| L03 | [Reference architecture](12-mlops-llmops.md#l03-reference-architecture) | Thin API, guardrails, stateless orchestrator, gateway owns keys, observability, one-layer retry | Request-path flowchart |
| L04 | [Model selection & routing](12-mlops-llmops.md#l04-model-selection-and-routing) | Static routing, cascade, fallback chain, trade-offs | Cascade flowchart; Lab: gateway |
| L05 | [LLM & AI gateways](12-mlops-llmops.md#l05-llm-and-ai-gateways) | Reverse proxy, virtual keys, LiteLLM/Portkey/cloud options, config, trade-offs | Gateway flowchart; Lab: gateway |
| L06 | [Prompt & config management](12-mlops-llmops.md#l06-prompt-and-config-management) | Immutable versions, labels, bundled config, Git vs registry, rollback as pointer move | Version/label flowchart |
| L07 | [Experiment tracking](12-mlops-llmops.md#l07-experiment-tracking-for-llm-apps) | One run per candidate, dataset hash, MLflow vs W&B Weave, example | — |
| L08 | [Evals as a release gate](12-mlops-llmops.md#l08-evals-as-a-release-gate) | Golden set, deterministic checks first, judge pinning, delta gate, budgets, gate code | Gate matrix flowchart |
| L09 | [CI/CD for LLM apps](12-mlops-llmops.md#l09-cicd-for-llm-apps) | Eval stage, mocked unit tests, eval cache, immutable bundle, canary, auto-rollback | Seven-stage pipeline |
| L10 | [Canary, shadow & flags](12-mlops-llmops.md#l10-canary-shadow-and-feature-flags) | Shadow vs canary vs flag, sticky bucketing, side-effect pitfall | Health-gate flow; Lab: canary |
| L11 | [Tracing with OpenTelemetry](12-mlops-llmops.md#l11-tracing-with-opentelemetry) | Trace/span, GenAI attributes, token and TTFT signals, content safety | Trace waterfall sequence |
| L12 | [Observability platforms](12-mlops-llmops.md#l12-observability-platforms) | Langfuse, LangSmith, Phoenix, Helicone, Datadog; OTel-first; self-host trade-offs | — |
| L13 | [Key metrics & dashboards](12-mlops-llmops.md#l13-key-metrics-and-dashboards) | TTFT, output speed, end-to-end latency, 429s, cost, p95/p99, slicing | — |
| L14 | [Logging & PII redaction](12-mlops-llmops.md#l14-logging-and-pii-redaction) | Redact before write, regex + NER, pseudonym token vault, retention, Presidio code | Redaction pipeline |
| L15 | [Quality & drift monitoring](12-mlops-llmops.md#l15-quality-and-drift-monitoring) | 100% cheap checks, 1–10% judges, leading vs lagging signals, thresholds | Monitoring flow |
| L16 | [User feedback loops](12-mlops-llmops.md#l16-user-feedback-loops) | Explicit vs implicit signals, trace ID join, weekly triage, new eval cases | Feedback loop |
| L17 | [Guardrails](12-mlops-llmops.md#l17-guardrails) | Input, model, output, action layers; deterministic action checks; repair once | Four-layer guardrail flow |
| L18 | [Timeouts, retries & breakers](12-mlops-llmops.md#l18-timeouts-retries-and-circuit-breakers) | Three timeout types, transient errors, jitter, retry budget, breaker states | Circuit-breaker state diagram |
| L19 | [Rate limits & provider failover](12-mlops-llmops.md#l19-rate-limits-and-provider-failover) | RPM/TPM, client-side throttle, per-tenant token bucket, batch API, failover | 429 failover sequence |
| L20 | [Caching](12-mlops-llmops.md#l20-caching) | Exact, semantic, prompt cache; static-prefix ordering; tenant safety | Cache layer table and lab: RAG |
| L21 | [Cost management & FinOps](12-mlops-llmops.md#l21-cost-management-and-finops) | Call-site attribution, output token cost, levers, 80/100% budgets, ledger | FinOps flow |
| L22 | [Self-hosted inference engines](12-mlops-llmops.md#l22-self-hosted-inference-engines) | vLLM, SGLang, TGI, Ollama/llama.cpp; when to self-host; vLLM command | — |
| L23 | [Batching, KV cache & quantization](12-mlops-llmops.md#l23-batching-kv-cache-and-quantization) | Continuous batching, KV budget formula, FP8/INT4, vLLM knobs | Batching flow |
| L24 | [GPU sizing & autoscaling](12-mlops-llmops.md#l24-gpu-sizing-and-autoscaling) | Memory-first sizing, load test at SLO, queue depth, warm floor, KEDA | Autoscaling loop |
| L25 | [Kubernetes & KServe](12-mlops-llmops.md#l25-kubernetes-and-kserve) | GPU pools, InferenceService, canary split, inference gateway, weight cache | KServe architecture |
| L26 | [Managed model platforms](12-mlops-llmops.md#l26-managed-model-platforms) | Bedrock, Vertex AI, AI Foundry; IAM and residency; capacity; model IDs | Decision tree |
| L27 | [Data & vector store operations](12-mlops-llmops.md#l27-data-and-vector-store-operations) | Incremental sync, full rebuild rules, no mixed embeddings, alias swap, deletes | Blue/green re-index flow |
| L28 | [Security & governance](12-mlops-llmops.md#l28-security-and-governance) | Vault keys, least privilege, egress, supply chain, audit log, inventory, EU AI Act phases | — |
| L29 | [Incident response & runbooks](12-mlops-llmops.md#l29-incident-response-and-runbooks) | Quality/safety severity, mitigate first, symptom table, runbook shape, game day | Incident loop |
| L30 | [Agent operations](12-mlops-llmops.md#l30-agent-operations) | Per-run budgets, loop detection, tool tiers, trajectory evals, trace tree | Agent run tree; Lab: agent |
| L31 | [Maturity model & quick reference](12-mlops-llmops.md#l31-maturity-model-and-quick-reference) | Five levels, defaults table, launch checklist, three habits | — |

## How the guide was checked

- All 111 numbered roadmap headings were compared with the phase files.
- All 31 LLMOps production topics (L01–L31) were matched to headings in Phase 12, Part B.
- Every phase file and the capstone contains at least one "Definition" statement.
- There are 72 Mermaid diagrams, and all 72 were parsed with Mermaid 11 with zero failures.
- All 102 internal links and anchors were checked; none are broken.
- The Visual Lab's JavaScript passed a syntax check. In a browser, autoplay, Next/Reset, tab switching, deep links, the canary rollback scenario, and mobile layout at 375 px all worked with no page errors. All five anchors (`#rag`, `#gateway`, `#agent`, `#lifecycle`, `#canary`) exist in the page.

For a quick start, read [README.md](README.md) and open [visual-lab.html](visual-lab.html).
