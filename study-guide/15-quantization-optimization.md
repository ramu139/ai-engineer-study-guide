# Phase 15 — Quantization, Optimization & Efficiency

**Goal:** run models faster and cheaper at scale.

**Definition in one line:** optimization reduces the memory, latency, and cost of running a model while keeping quality inside your limit. Quantization reduces the bits per weight; inference tricks use the GPU better.

```mermaid
flowchart LR
    M[Original model: FP32 weights] --> Q[Quantize: FP16, BF16, FP8, INT8, INT4]
    M --> D[Distill into a smaller student]
    M --> P[Prune low-value weights]
    Q --> S[Serve: vLLM, SGLang, TGI, llama.cpp, TensorRT-LLM]
    D --> S
    P --> S
    S --> B[Batching + KV cache + prefix caching]
    B --> O[Measure: quality, TTFT, tokens/s, memory, cost per 1M tokens]
```

## 15.1 Model quantization

**Definition.** Quantization stores weights in fewer bits. A smaller model uses less memory, moves faster through memory bandwidth, and often runs faster, with some quality loss.

- **Path:** FP32 (32-bit) → FP16/BF16 (16-bit) → FP8 (8-bit float) → INT8 → INT4.
- **PTQ (Post-Training Quantization):** convert a trained model directly. Fast and common.
- **QAT (Quantization-Aware Training):** simulate low precision during training for better accuracy. Slower.
- **GPTQ:** layer-by-layer post-training 4-bit quantization for LLMs.
- **AWQ (Activation-aware Weight Quantization):** protects the most important weights; often better quality at 4-bit.
- **GGUF:** file format for `llama.cpp`, used by Ollama and local apps. Easy to run on CPU or Mac.
- **bitsandbytes:** library for 8-bit and 4-bit loading in PyTorch/Transformers (used in QLoRA).

**Rule of thumb:** 4-bit cuts weight memory about 4× versus FP16 and often keeps most quality. Test on your own tasks.

**Watch out.** Quantization can hurt exact tasks such as arithmetic, code, JSON output, or long reasoning. Measure task accuracy, not only perplexity.

## 15.2 Inference optimization

**Definition.** Inference optimization makes each generated token faster or serves more users on the same GPU.

- **KV cache:** store past attention keys and values. Avoids recomputing the prefix.
- **Continuous batching:** add and remove requests from a running batch every step (vLLM/SGLang). Much higher throughput than waiting for a full batch.
- **Speculative decoding:** a small draft model proposes tokens; the big model checks them in one pass. Gives the same output with faster generation when the draft is often right.
- **Flash Attention v2:** exact attention with less memory traffic on GPU.
- **Tensor parallelism:** split each layer across GPUs. Good within one fast node.
- **Pipeline parallelism:** split layers across GPUs and process stages in a pipeline. Useful across nodes, but has idle bubble time.
- **Prefix caching:** reuse the processed prompt prefix for repeated system prompts and documents.

**Metrics to measure:** time to first token (TTFT), tokens per second, requests per second, GPU memory, concurrency at the latency SLO, and cost per million tokens.

```mermaid
flowchart TB
    R[Requests arrive] --> Q[Queue]
    Q --> CB[Continuous batcher]
    CB --> G1[GPU step 1: requests A, B]
    G1 --> G2[GPU step 2: B, C, D]
    G2 --> G3[GPU step 3: C, E]
    G3 --> OUT[Stream tokens to each user]
    KV[(KV cache: grows and shrinks per request)] --> CB
```

**Watch out.** Speculative decoding is not free speed. If the draft model is wrong often, the big model rejects tokens and you gain little. Measure acceptance rate on your traffic.

## 15.3 Small Language Models (SLMs)

**Definition.** A small language model (SLM) is a model in roughly the 0.5B–8B range, designed to run cheaply, quickly, or on-device.

- **Examples:** Phi-3 / Phi-4 (Microsoft), Gemma 2 2B (Google), Mistral 7B, Qwen small models (multilingual), SmolLM (tiny/edge).
- **SLMs win when:** the task is narrow, the latency budget is tight, data must stay local, or cost matters.
- A fine-tuned SLM can beat a large general model on one specific task.
- **On-device AI:** run on phones or laptops with no network. Needs quantization and careful memory limits.

**Watch out.** For open-ended reasoning or long context, SLMs still trail larger models. Route hard requests to a larger model and keep easy ones on the SLM.

## 15.4 Knowledge distillation

**Definition.** Knowledge distillation trains a small student model to copy the behaviour of a large teacher model.

- **Teacher** (large model) → **Student** (small model).
- The student learns from the teacher's **soft labels** (probability distributions), not only hard labels. Soft labels carry information about which wrong answers are close.
- **Intermediate-layer distillation** matches internal representations, not just outputs.
- **Examples:** DistilBERT, TinyLlama.
- **Goal:** keep much of the capability at a fraction of the size and cost.

**Watch out.** Distillation needs teacher outputs on many inputs. Include edge cases and errors you care about; the student copies the teacher's mistakes too.

## 15.5 Serving engines

**Definition.** A serving engine loads a model, batches requests, manages GPU memory, and exposes an inference API.

- **vLLM:** PagedAttention, continuous batching, prefix caching; high throughput. Broad default for self-hosted LLM APIs.
- **SGLang:** RadixAttention for shared prefixes; strong for RAG, agents, and multi-turn chat.
- **TGI:** Hugging Face production server. In maintenance mode since Dec 2025; keep existing deployments, start new ones on vLLM or SGLang.
- **Ollama:** easy local serving and model management.
- **llama.cpp:** CPU and edge inference with GGUF.
- **ONNX Runtime:** portable inference across hardware.
- **TensorRT-LLM:** NVIDIA-optimized low latency on NVIDIA GPUs.

## Choosing a setup

**Definition.** Choose by where the model runs, who uses it, and which limit matters: latency, throughput, memory, or cost.

| Need | Pick |
|---|---|
| Local dev, prototype | Ollama |
| High-throughput GPU server | vLLM (or SGLang for prefix-heavy work) |
| One API for many providers | LiteLLM |
| Run on laptop or CPU | llama.cpp + GGUF |
| Lowest NVIDIA latency | TensorRT-LLM |
| In-region managed deployment | Bedrock, Vertex AI, or Azure AI Foundry |

**How to choose with numbers.** (1) Pick the smallest model that passes your evals. (2) Quantize and re-evaluate. (3) Load-test at your p95 latency target. (4) Compute cost per million tokens including idle GPU time. Compare with API price.

## Projects

- 🟢 **Local LLM Setup** – Ollama with LLaMA 3, Mistral, Gemma; chat UI; measure latency and memory.
- 🟡 **Quantization Comparison** – LLaMA 3 8B at 8-bit and 4-bit (GPTQ, AWQ); compare perplexity, speed, memory, and task accuracy.
- 🔴 **High-Throughput Inference Server** – vLLM with multiple models, request batching, load balancing, benchmarks.

## Check yourself

1. What is the difference between PTQ and QAT?
2. Why does continuous batching improve throughput so much?
3. How does speculative decoding stay exact?
4. When would a 3B fine-tuned model beat a 70B model in production?
5. Tensor vs pipeline parallelism: what is split in each?
6. Why does 4-bit quantization sometimes break code or math tasks even when perplexity looks fine?
