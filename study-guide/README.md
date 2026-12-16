# AI Engineer Study Guide (2026)

One complete guide for the **AI Engineer Roadmap 2026**. Every numbered roadmap topic has a definition, a plain-language explanation, a diagram, and common pitfalls. Phase 12 also includes all **31 LLMOps production topics**.

**Start here:** [Open the animated Visual Lab](visual-lab.html) · [See the topic coverage map](topic-coverage.md) · [Read Phase 0](00-mindset.md)

![Visual Lab preview: the animated RAG pipeline with one stage highlighted](visual-lab-preview.png)

*Preview of the Visual Lab: press Play, follow the dot, and read one clear explanation per step.*

## What is inside

| Item | Count |
|---|---|
| Roadmap phases | 17 (Phase 0–17) + Capstone |
| Numbered roadmap topics (1.1–17.6) | 111, all covered with definitions and detail |
| LLMOps production topics (L01–L31) | 31, all in Phase 12 |
| Mermaid workflow diagrams | 72 across the guide |
| Animated flows in the Visual Lab | 5: RAG, gateway, agent, lifecycle, canary |
| Projects from the roadmap | 3 per phase (Phase 17 practice projects are labelled additions) |

> **Coverage checked:** 16 December 2026. See [topic-coverage.md](topic-coverage.md) for the full map.

## Files

| File | Phase | What you learn |
|---|---|---|
| [00-mindset.md](00-mindset.md) | 0 | What an AI Engineer does, AI Engineer vs ML Engineer, FDE role, how a feature ships |
| [01-python.md](01-python.md) | 1 | Python for AI work, NumPy, Pandas, async, project structure |
| [02-math.md](02-math.md) | 2 | Linear algebra, calculus, probability, optimization, information theory |
| [03-machine-learning.md](03-machine-learning.md) | 3 | Classic ML, scikit-learn, evaluation, overfitting |
| [04-deep-learning.md](04-deep-learning.md) | 4 | Neural nets, CNN, RNN, attention, PyTorch, transfer learning |
| [05-nlp-transformers.md](05-nlp-transformers.md) | 5 | NLP pipeline, embeddings, tokenizers, transformer architecture |
| [06-llm-engineering.md](06-llm-engineering.md) | 6 | LLM internals, prompting, provider APIs, integration and security |
| [07-multi-llm-orchestration.md](07-multi-llm-orchestration.md) | 7 | Routing, fallback, gateways, MCP, LangChain, LangGraph, CrewAI |
| [08-rag-vector-db.md](08-rag-vector-db.md) | 8 | Embeddings, chunking, vector DBs, advanced RAG, evaluation |
| [09-ai-agents.md](09-ai-agents.md) | 9 | Tools, memory, planning, multi-agent, research-agent framework, safety |
| [10-fine-tuning.md](10-fine-tuning.md) | 10 | Full fine-tuning, LoRA, QLoRA, datasets, evaluation |
| [11-generative-ai.md](11-generative-ai.md) | 11 | VAE, GAN, diffusion, image/audio/video/multimodal AI |
| [12-mlops-llmops.md](12-mlops-llmops.md) | 12 | Roadmap MLOps 12.1–12.10 **plus all 31 LLMOps production topics (L01–L31)** |
| [13-system-design.md](13-system-design.md) | 13 | Design framework, classic architectures, caching, async, cost |
| [14-sql-databases.md](14-sql-databases.md) | 14 | Core SQL, advanced SQL, pgvector, schema design, NoSQL |
| [15-quantization-optimization.md](15-quantization-optimization.md) | 15 | Quantization, inference speed, SLMs, distillation, serving engines |
| [16-reinforcement-learning.md](16-reinforcement-learning.md) | 16 | RL basics, PPO, RLHF, DPO, GRPO, multi-agent RL |
| [17-ethics-safety-governance.md](17-ethics-safety-governance.md) | 17 | Prompt injection, bias, privacy, explainability, regulation |
| [capstone.md](capstone.md) | Capstone | Build the production multi-LLM AI platform |
| [topic-coverage.md](topic-coverage.md) | Audit | Map of every roadmap topic and LLMOps topic to its explanation and diagram |
| [visual-lab.html](visual-lab.html) | Practice | Five playable, animated workflows that run offline in a browser |
| [index.html](index.html) | Shortcut | Opens the Visual Lab when you serve this folder with a local web server |

## How to use this guide

1. **Read the phase file before you study that phase.** It gives you the map.
2. **Use the definition first.** Each section starts with a plain meaning, then explains how it works.
3. **Trace the diagram.** Follow the arrows and say each step out loud. If you cannot explain an arrow, reread that section.
4. **Open the Visual Lab** for the animated version of key flows. Press Play, watch one step, then explain it in your own words.
5. **Answer "Check yourself"** at the end of each file. If you cannot answer, you are not ready for the projects.
6. **Do the three projects** at the end of each phase: Easy → Medium → Hard.
7. **Keep one repo** ("the platform") and add features to it as you go.

## Diagrams and animations

- **Mermaid diagrams** are inside the Markdown files. They render on GitHub and in most Markdown viewers (VS Code with a Mermaid extension, Obsidian, Typora, MkDocs). If your viewer shows the code block instead of a picture, switch to a viewer that supports Mermaid.
- **The Visual Lab** is a single HTML file with no dependencies. Open [visual-lab.html](visual-lab.html) in any browser, or double-click it from your file manager. It works offline. If you serve this folder with a local web server, [index.html](index.html) opens the lab for you.
- **Lab controls:** Play/Pause, Next step, Reset. Click any card to jump to that step. In the canary lab, switch between **Healthy release** and **Bad release** to see automatic rollback.
- **Reduced motion:** if your system asks for reduced motion, animations start paused. Press Play to run them.
- **Colour legend in the lab:** teal = normal step, amber = safety check or alternate path, red = human approval or rollback.

### Animated lab map

| Animated flow | Use it with | What you see |
|---|---|---|
| [RAG pipeline](visual-lab.html#rag) | Phase 6, 8, 12 | Document ingestion, then question → retrieve → rerank → cited answer |
| [Gateway & fallback](visual-lab.html#gateway) | Phase 6, 7, 12 | Virtual key, routing, cascade escalation, failover, trace |
| [Agent loop](visual-lab.html#agent) | Phase 9, 12 | Goal, plan, tool call, observation, budget check, human approval |
| [LLMOps lifecycle](visual-lab.html#lifecycle) | Phase 12 (L02) | Scope → Prototype → Evaluate → Release → Observe → Improve → back to Evaluate |
| [Canary rollout](visual-lab.html#canary) | Phase 12 (L10) | Shadow, 5% canary, health gate, ramp to 100%, or rollback on failure |

## Learning paths (from the roadmap)

| Path | Order | Time |
|---|---|---|
| Fresher | 1 → 2 → 3 → 4 | Foundation first |
| Mid-level | 3, then fill 1–2 gaps | — |
| Expert | 5 → 6 → 7 → 8 | Systems and architecture |
| A – Product AI Engineer | 0 → 1 → 2 (lite) → 6 → 7 → 8 → 9 → 12 → 13 → Capstone | 6–9 months |
| B – ML Engineer | 0 → 1 → 2 → 3 → 4 → 5 → 10 → 15 → 16 → Capstone | 9–12 months |
| C – AI Architect | 0 → 1 (lite) → 6 → 7 → 8 → 9 → 12 → 13 → 14 → 15 → Capstone | 6 months |
| FDE + AI Engineer | Path A + 14 + 17 + customer-facing habits | ~10 months |

**FDE** means Forward Deployed Engineer: a customer-facing engineer who finds the real workflow problem, builds the solution, and hands it over with training and runbooks.

## Skills by value (from the roadmap)

- **Tier 1 (must have):** Python, math basics, ML basics, FastAPI, LLM APIs, prompt engineering, RAG basics, LangChain/LlamaIndex.
- **Tier 2 (stand out):** multi-LLM orchestration, LangGraph, LoRA/QLoRA, HuggingFace, Kubernetes, LLMOps, MCP, vector DBs, vLLM, multimodal.
- **Tier 3 (senior):** RLHF/DPO pipelines, distributed training, advanced RAG, system design at scale, GPU infra, AI safety, business impact measurement.

## Recommended resources

| Topic | Resource |
|---|---|
| Linear algebra | 3Blue1Brown – Essence of Linear Algebra (YouTube) |
| Calculus | 3Blue1Brown – Essence of Calculus (YouTube) |
| Probability | Harvard Statistics 110 (YouTube) |
| Math for ML | Mathematics for Machine Learning (free PDF) |
| Python basics | Automate the Boring Stuff (free online) |
| NumPy/Pandas | Python for Data Analysis – Wes McKinney |
| Deep learning | Andrej Karpathy – Neural Networks: Zero to Hero |
| PyTorch | fast.ai Practical Deep Learning |
| Build GPT | Andrej Karpathy – Let's build GPT |
| LLMs | Hugging Face NLP Course (free) |
| Transformers | Natural Language Processing with Transformers – Tunstall |
| Prompting | Anthropic Prompt Engineering Guide |
| LangChain | LangChain docs + LangSmith |
| RAG | LlamaIndex docs |
| Agents | LangGraph docs |
| Fine-tuning | HuggingFace PEFT docs |
| MLOps | madewithml.com |
| LLMOps | LangSmith + Langfuse docs |
| System design | Designing Machine Learning Systems – Chip Huyen |
| AI engineering | AI Engineering – Chip Huyen |

## Related files in this workspace

- [fde-ai-engineer-2-month-plan.md](../fde-ai-engineer-2-month-plan.md) – compressed 8-week FDE + AI Engineer plan.
- [topic-coverage.md](topic-coverage.md) – audit table for every roadmap and LLMOps topic.
