# Phase 0 — Mindset & Orientation

**Goal:** understand the job before you learn the tools. An AI Engineer connects models to real products that people can trust.

**Definition in one line:** an AI Engineer turns model capability into a reliable product feature. You integrate models, design context and workflows, and ship systems that are safe, measured, and affordable.

```mermaid
flowchart LR
    U[User problem] --> D[Define task and success metric]
    D --> C[Choose model and context]
    C --> B[Build API, RAG, or agent workflow]
    B --> E[Evaluate quality, latency, cost]
    E -->|pass| S[Ship behind a gate and monitor]
    E -->|fail| C
    S --> F[Collect traces and feedback]
    F --> D
```

## What an AI Engineer is

An AI Engineer is **not** a data scientist or an ML researcher. You are the bridge between powerful AI models and real-world products.

Your work:
- Pick the right model for each task (OpenAI, Claude, Gemini, Mistral, open-source).
- Build pipelines with routing, fallback, and cost control.
- Build RAG systems: search private data, then let the model answer from it.
- Build agents that use tools and memory.
- Deploy systems that are reliable, secure, and cheap enough.

**Definition: RAG.** Retrieval-Augmented Generation. You fetch relevant text from your own data and put it in the prompt, so the model answers from that text instead of memory alone.

**Definition: agent.** A model that decides its next step in a loop and can call tools. A fixed workflow follows written steps; an agent chooses steps at run time.

## AI Engineer vs ML Engineer

| AI Engineer | ML Engineer |
|---|---|
| Uses pre-trained models via APIs | Trains models from scratch |
| Integration, prompting, orchestration | Data pipelines, model evaluation |
| Fast time to market | Slower, research-heavy |
| Product and software skills | Deep math and ML skills |

A **Forward Deployed Engineer (FDE)** is a related customer-facing role. An FDE works inside or next to a customer team, finds the real workflow problem, builds the AI solution, and hands it over with training and runbooks. The FDE path uses the same engineering skills plus discovery, communication, and delivery habits.

## Why this role exists in 2026

Models are good and cheap to rent. The hard part moved to the product: context, data, reliability, cost, and safety. Companies need people who can ship.

## Skills companies hire for

- Multi-LLM orchestration: route queries across providers.
- RAG and vector databases.
- Agents and agentic workflows.
- LLMOps: monitoring, evaluation, cost tracking.
- Prompt engineering at scale: versioning, evals, A/B tests.
- Fine-tuning with LoRA and QLoRA.
- MCP (Model Context Protocol): a standard way to connect models to tools.
- Multimodal systems: text, image, and audio.
- Cost and inference optimization.

## How to learn (the roadmap method)

Every phase ends with three projects:
- 🟢 **Easy** – prove the basic idea.
- 🟡 **Medium** – use real-world patterns.
- 🔴 **Hard** – production-grade, multi-service, scalable.

Theory alone is not enough. Ship something every phase. For each project, write three lines: the problem, the measured result, and what you would change next.

## How a feature gets shipped (workflow)

1. **Find the task.** Write the user, the input, and the desired output in one sentence.
2. **Set a budget.** Pick a quality bar, a latency limit, and a cost per request.
3. **Prototype.** Try a prompt, a model, and context. Use 20–50 real examples.
4. **Measure.** Build a small eval set. Compare against the current way of working.
5. **Harden.** Add timeouts, fallback, guardrails, and logging.
6. **Release slowly.** Use a canary and a kill switch. Watch quality and cost.
7. **Improve.** Turn failures into eval cases.

**Watch out.** "It looked good in the demo" is not a result. A demo shows one happy path. Production needs proof across many inputs and failure cases.

## Check yourself

1. What does an AI Engineer do that an ML Engineer does not?
2. Name four skills companies ask for in AI Engineer job posts.
3. Why is a project-driven approach better than watching videos only?
4. What is the difference between a fixed workflow and an agent?
5. What three numbers should every AI feature report?
