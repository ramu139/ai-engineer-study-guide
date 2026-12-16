# Phase 6 — LLM Engineering (Core Domain)

**Goal:** master LLM fundamentals, provider APIs, and production patterns.

**Definition in one line:** LLM engineering is the work of turning a text model into a dependable feature: prompt design, API calls, context limits, streaming, fallback, cost, and security.

```mermaid
flowchart LR
    C[Client] --> API[Your backend API]
    API --> A[Auth, rate limit, token count]
    A --> P[Build prompt: system + history + context]
    P --> M[Call provider or gateway]
    M -->|stream chunks| S[Validate and stream to client]
    M -->|error or limit| F[Retry with backoff, then fallback model]
    F --> S
    M -. tokens, latency, cost .-> L[(Logs and metrics)]
    S -. feedback .-> L
```

## 6.1 LLM fundamentals

**Definition.** An LLM is a large transformer trained to predict the next token. At inference it generates text one token at a time from the prompt and its weights.

**At scale (1B → 100B+ parameters):**
- **Context window:** the maximum tokens the model can attend to (input + output). Longer context costs more and can hurt focus ("lost in the middle").
- **KV cache:** stores past Keys and Values so each new token does not recompute the whole prefix. This is why generation is faster token by token but uses lots of memory.
- **Tokenization at scale:** the same subword idea; token counts decide cost and context fit.
- **Positional encodings:** Absolute, Relative, **RoPE** (rotary, most modern models), **ALiBi** (bias by distance).
- **Flash Attention:** same math, less memory and faster via smart GPU tiling.
- **GQA (Grouped Query Attention):** several query heads share one KV head → smaller KV cache (LLaMA 3).
- **Sliding window attention:** each token attends only to a fixed recent window (Mistral), with some layers passing information further.

**How LLMs are trained:**
1. **Pretraining:** predict the next token on internet-scale text. Learns general knowledge.
2. **Instruction tuning (SFT):** learn to follow instructions from example pairs.
3. **RLHF:** train a reward model from human preferences, then optimize with PPO.
4. **Constitutional AI:** AI feedback guided by written principles (Anthropic).
5. **DPO:** directly optimize on chosen/rejected pairs; simpler than RLHF.
- **Scaling laws:** loss falls predictably with more parameters, data, and compute, until it meets limits.

**Watch out.** A model that fits 200K tokens does not attend equally well to every position. Put key instructions near the start or end, and retrieve only relevant context.

## 6.2 Prompt engineering (production grade)

**Definition.** Prompt engineering is writing the instructions, context, examples, and output format so a model gives useful and reliable results.

**Prompt anatomy:** system prompt (role and rules) + user message + assistant turns (history) + optional examples + retrieved context.

**Techniques:**
- Zero-shot, one-shot, few-shot (give examples).
- **Chain-of-Thought:** ask for step-by-step reasoning on hard tasks.
- **Self-consistency:** sample several reasoning paths and vote.
- **ReAct:** alternate Thought → Action → Observation; the base of agents.
- **Tree of Thoughts:** explore several reasoning branches.
- **Structured output:** demand JSON or XML; use schema validation. Use provider structured-output features when available.
- **Role prompting:** "You are a senior code reviewer."
- **Prompt chaining:** output of prompt A feeds prompt B.

```mermaid
flowchart LR
    S[System prompt: role, rules, limits] --> P[Prompt assembly]
    U[User message] --> P
    H[Relevant history or summary] --> P
    R[Retrieved context] --> P
    E[Few-shot examples] --> P
    P --> M[Model]
    M --> V{Schema valid?}
    V -->|yes| OUT[Output]
    V -->|no, one repair| M
    V -->|still no| FB[Safe fallback]
```

**Production habits:**
- State the task, the output format, and the limits. State what NOT to do.
- Give examples for hard-to-describe formats.
- **Version prompts** (v1, v2) and **A/B test** them.
- Compress prompts to save tokens (remove filler).
- Defend against **prompt injection** (untrusted text that tries to change instructions).
- Tools: PromptLayer, LangSmith, OpenAI Playground, Anthropic Console.

**Watch out.** Adding many rules can make a prompt worse. Test each change on the same eval set. A prompt is configuration, not magic.

## 6.3 Provider APIs

**Definition.** A provider API is a vendor endpoint that runs a model for you. The main APIs have a similar shape: messages in, generated text or tool calls out.

**OpenAI:** Chat Completions and Responses APIs (`messages` array), function/tool calling, JSON mode, streaming (SSE), embeddings, vision, file search, Batch API, `tiktoken` for token counts, rate limits.

**Anthropic (Claude):** Messages API, system prompt as a separate field, long context, vision, tool use, streaming.

**Google Gemini:** Pro and Flash models, multimodal input, search grounding, context caching (lower cost for repeated context).

**Mistral:** small and large models, function calling, JSON mode, some open weights.

**Meta LLaMA:** run locally with Ollama; fine-tune with PEFT.

**Others:** Cohere (embeddings, rerank), NVIDIA NIM (optimized inference), Groq (very fast inference), Together AI (open model hosting), Replicate (hosted model APIs).

**Watch out.** SDKs and model names change. Keep provider calls behind your own thin interface, so swapping a model is a config change, not a rewrite.

## 6.4 Integration patterns

**Definition.** Integration patterns are the standard ways a production app handles real API limits, slow responses, and failures.

**Token limits:**
- Count tokens before sending (`tiktoken`, provider tokenizer).
- Truncate old or low-value content; summarize old history; keep the system prompt short.
- Reserve output tokens: input tokens + `max_tokens` must fit the context window.

**Streaming (SSE):**
- The server sends `data:` chunks; the client renders tokens as they arrive.
- Lowers perceived latency; total time can stay the same.
- FastAPI: return `StreamingResponse`.

```mermaid
sequenceDiagram
    participant C as Client
    participant A as FastAPI
    participant P as Provider
    C->>A: POST /chat
    A->>P: messages.create(stream=true)
    P-->>A: token chunk 1
    A-->>C: data: chunk 1
    P-->>A: token chunk 2
    A-->>C: data: chunk 2
    P-->>A: [DONE] + usage
    A-->>C: data: [DONE]
```

**Rate limits and retries:**
- Exponential backoff with jitter; respect `Retry-After`.
- Queue requests; use a circuit breaker to stop calling a failing provider for a while.
- Retry in one layer only.

**Cost control:**
- Log tokens per user and per feature.
- Route easy tasks to cheap models.
- Compress prompts; summarize context.
- Cache responses with a SHA-256 hash of the normalised prompt, model, and parameters.
- Use async or batch for non-realtime work.

**Errors and fallback:**
```python
try:
    resp = call_primary(prompt)
except RateLimitError:
    resp = cached_or(fallback_model(prompt))
except APIError:
    resp = fallback_model(prompt)
except Exception:
    resp = DEFAULT_MESSAGE
```

**Watch out.** Do not catch every error and hide it. Log the error type, provider, request ID, and fallback result. Otherwise you cannot see a slow quality drop.

## 6.5 Secure integration

**Definition.** Secure integration keeps provider keys, user data, and spend protected while the app calls models.

- Never put API keys in frontend code or git.
- `.env` locally; a secret manager in production.
- **Backend proxy:** client → your API → provider. The client never sees the key.
- Per-user rate limiting with Redis.
- Rotate keys on a schedule.
- Log requests and errors, but not secrets. Redact PII before logs.
- Validate and limit file uploads before sending them to a model.

**Watch out.** A key in a mobile app or browser bundle is public. Anyone can extract it. All model calls must go through your server or a gateway with short-lived tokens.

## Projects

- 🟢 **Multi-Provider Chatbot** – switch between OpenAI, Claude, and Gemini; SSE streaming; Redis history.
- 🟡 **AI Resume Ranker** – PDF → text → match with job description; score, missing skills; Redis cache with SHA-256.
- 🔴 **Production AI Middleware** – routing, rate limits, cost tracking, fallback, prompt logs, token counting, async batching.

## Check yourself

1. What is a KV cache and why does it make generation fast?
2. Explain ReAct prompting.
3. Why must the API key live on the server?
4. How does exponential backoff with jitter stop retry storms?
5. Name three ways to cut LLM cost.
6. What is the difference between prompt injection and jailbreaking?
7. Why must input tokens + `max_tokens` fit the context window?
