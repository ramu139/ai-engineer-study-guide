# Phase 10 — Fine-Tuning & Model Customization

**Goal:** adapt a model to a specific domain, format, or behaviour.

**Definition in one line:** fine-tuning continues training a pretrained model on your examples so it learns a task, style, or output format. It changes how the model behaves, not what facts it knows.

```mermaid
flowchart TD
    P[Need better output] --> Q{Is the problem missing knowledge<br/>or a changing fact?}
    Q -->|yes| RAG[Use RAG, not fine-tuning]
    Q -->|no| PR{Prompt and few-shot<br/>already good enough?}
    PR -->|yes| PROMPT[Stop. Keep the prompt.]
    PR -->|no| DATA{Do you have 50–1,000+<br/>clean examples?}
    DATA -->|no| COLLECT[Collect and label data first]
    DATA -->|yes| FT{Fine-tune how?}
    FT -->|small GPU budget| LORA[LoRA or QLoRA]
    FT -->|full control and compute| FULL[Full fine-tuning]
    LORA --> EVAL[Compare with prompt-only and base model]
    FULL --> EVAL
    EVAL -->|better on task, no regressions| SHIP[Deploy and keep regression tests]
    EVAL -->|not better| PR
```

## 10.1 When to fine-tune

**Definition.** Fine-tuning is the right tool when the model must learn a pattern from examples, not when it needs a new fact.

**Fine-tune when:**
- You need a very consistent output format that prompting cannot hold.
- You have real domain data (medical, legal, code).
- You want to shorten prompts by teaching instructions into the model.
- You need better quality on one narrow task.
- You need a smaller model to match a larger model on one task (cost or latency win).

**Do not fine-tune when:**
- RAG can solve it (knowledge → RAG).
- You have fewer than about 50–100 good examples.
- A good prompt already works.
- You need fresh knowledge: fine-tuning does not add live facts reliably.

**Watch out.** Fine-tuning on facts can make a model sound confident about stale or wrong facts. Use RAG for knowledge that changes.

## 10.2 Full fine-tuning

**Definition.** Full fine-tuning updates all weights of the pretrained model on your dataset. It gives the most control and needs the most memory and compute.

- Prepare data as prompt/completion or instruction pairs:
  `{"prompt": "...", "completion": "..."}`.
- Fine-tune via a provider API or HuggingFace `Trainer` with open models.
- Data quality beats data quantity.
- Keep a validation set to catch overfitting.
- Hyperparameters: learning rate, epochs, batch size. Start small (1–3 epochs) with a low learning rate.
- Save checkpoints and log training loss and validation loss.

**Watch out.** Full fine-tuning a large model can cost more than the API savings you hope to get. Estimate cost and latency before you start.

## 10.3 Parameter-efficient fine-tuning (PEFT)

**Definition.** PEFT trains a tiny fraction of parameters while the base model stays frozen. LoRA and QLoRA are the standard methods.

**LoRA (Low-Rank Adaptation):**
- Adds two small trainable matrices, A and B, beside existing weight matrices. Base weights stay frozen.
- The update is `ΔW = B·A`, where the rank `r` is much smaller than the layer size.
- `r` (rank) = capacity vs size. `alpha` = scaling.
- Apply to attention projections (and maybe MLP layers).
- After training you can merge the LoRA weights into the base model for inference, or keep them separate as an adapter.

```mermaid
flowchart LR
    X[Input x] --> W[Frozen base weight W]
    X --> A[Trainable A: d to r]
    A --> B[Trainable B: r to d]
    W --> PLUS((+))
    B --> PLUS
    PLUS --> Y[Output y = Wx + BAx]
    style W fill:#e8eefc
    style A fill:#ffe9c7
    style B fill:#ffe9c7
```

**QLoRA:**
- Load the base model in 4-bit (NF4 quantization), then train LoRA adapters on top.
- Lets you fine-tune large models on one consumer GPU.
- Slightly slower, with a small quality loss.

**Other PEFT:** Prefix tuning, prompt tuning (learned soft prompts), IA3 (learned vectors added to attention/FFN).

**Watch out.** LoRA saves memory, not data quality problems. A small, noisy dataset gives a small, noisy adapter. Compare rank `r=8` with `r=16` or `r=32`; more capacity is not always better.

## 10.4 Tools

**Definition.** Fine-tuning tools handle dataset loading, training loops, memory saving, and experiment tracking.

- **HuggingFace PEFT** – LoRA and QLoRA standard.
- **TRL** – SFT, RLHF, and DPO trainers.
- **Unsloth** – faster, lower-memory fine-tuning for supported models.
- **Axolotl** – config-driven production fine-tuning.
- **LLaMA-Factory** – easy UI for many fine-tuning methods.
- **W&B / MLflow** – track runs and versions.

**Watch out.** Record library versions, base model commit hash, dataset hash, and adapter config. A LoRA adapter is only reproducible with all four.

## 10.5 Dataset preparation

**Definition.** Dataset preparation turns raw examples into clean prompt-completion or chat-format rows that teach the behaviour you want.

- **Formats:** Alpaca (instruction/input/output), ShareGPT (chat turns), DPO (chosen vs rejected).
- **Clean and deduplicate.** Remove repetitive and low-quality rows.
- **Augment:** rephrase and generate variations. Check the variations for errors.
- **Filter by quality:** length, language, toxicity, correctness.
- **Mix data:** keep some general examples so the model does not forget its base skills.
- **Split:** train, validation, and a held-out test set that you do not tune on.

**Watch out.** If the training data contains contradictions, the model learns both. Review a random sample by hand before training.

## 10.6 Evaluation after fine-tuning

**Definition.** Post-fine-tuning evaluation checks whether the new model is better on the target task without becoming worse on other tasks.

- Task metrics: accuracy, F1, BLEU, ROUGE, exact match.
- Benchmarks: MMLU (general knowledge), HumanEval (code), MT-Bench (chat).
- Human evaluation and **LLM-as-judge** on a fixed rubric.
- **Regression tests:** make sure other tasks did not get worse.
- Always compare against the base model and the prompt-only baseline.
- Track cost and latency per request, not only quality.

**Watch out.** A tuned model can memorize test examples. Keep the test set hidden from training and prompt iteration.

## Projects

- 🟢 **Fine-tune on Custom Q&A** – 100 pairs via a provider API; compare base vs tuned.
- 🟡 **LoRA Fine-tune LLaMA on Code** – LLaMA 3 8B + LoRA; evaluate on HumanEval.
- 🔴 **Full RLHF Pipeline** – preference data → reward model → DPO → custom benchmark.

## Check yourself

1. Give one task that needs RAG, and one that needs fine-tuning.
2. What does LoRA freeze, and what does it train?
3. Why can QLoRA fit a large model on one GPU?
4. Why keep a general-data mix in the training set?
5. What proves the fine-tune actually helped?
6. Why is a LoRA adapter not reproducible without a dataset hash and base model version?
