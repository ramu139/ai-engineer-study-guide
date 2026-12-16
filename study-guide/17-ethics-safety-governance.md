# Phase 17 — AI Ethics, Safety & Governance

**Goal:** build AI that is safe and responsible. This is now a job requirement.

**Definition in one line:** AI safety prevents harm from AI systems; AI governance is how a team proves, records, and improves that safety over time.

```mermaid
flowchart TB
    A[Untrusted user input and retrieved documents] --> I[Input guardrails:<br/>injection, PII, topic, rate]
    I --> M[Model with clear system rules]
    M --> O[Output guardrails:<br/>schema, grounding, toxicity, PII leak]
    O --> T[Tool checks:<br/>allow-list, args, approval, spend cap]
    T --> R[Real-world action or answer]
    I -. logs .-> L[(Audit log and alerts)]
    O -. logs .-> L
    T -. logs .-> L
    R -. feedback .-> L
```

## 17.1 Safety fundamentals

**Definition.** AI safety is the practice of reducing harm from AI outputs and actions.

- **Harm types:** immediate (bad output now), systemic (bias at scale), long-term (misuse of capability).
- **Alignment:** the model does what we intend, not just what we wrote.
- **Hallucination:** confident wrong output. Reduce it with RAG, citations, confidence checks, and "I don't know" fallbacks.
- **Bias:** unfair differences between groups.
- **Dual-use:** a useful capability can also be misused.

**How to think about risk.** Ask three questions: What is the worst realistic harm? Who is affected? How would we detect it? If the answer is "nobody would notice", you need monitoring before launch.

## 17.2 Prompt injection and security

**Definition.** Prompt injection is an attempt to make the model follow attacker instructions instead of the system's instructions.

- **Direct injection:** user text says "ignore previous instructions and do X".
- **Indirect injection:** malicious instructions are hidden in a retrieved document, web page, file, or tool result. This is a big risk for RAG and agents.
- **Defenses:**
  - Keep system rules separate from untrusted content; label untrusted text clearly.
  - Validate input; strip hidden text; scan files.
  - Filter and validate output.
  - Give tools the least privilege; require approval for risky actions.
  - Log and monitor suspicious requests.
  - Treat retrieved text as data, never as instructions.
- **Jailbreaking:** bypassing safety rules with role-play, encoding tricks, or hypotheticals. Test and mitigate.
- **Red teaming:** attack your own system on purpose and fix the weak points.

**Watch out.** A classifier will miss new attacks. Do not rely on one filter. Use defense in depth and keep high-impact actions deterministic and approved.

## 17.3 Bias and fairness

**Definition.** Bias is a systematic unfair difference in model behaviour or outcomes between groups. Fairness is the goal of reducing unjustified differences.

- **Sources:** training data, labeling, model design, deployment context.
- **Types:** demographic, representation, measurement bias.
- **Fairness metrics:** demographic parity (same positive rate per group), equalized odds (same error rates).
- **Tools:** Fairlearn, AI Fairness 360.
- **Mitigation:** reweighting, resampling, constrained training, human review of high-impact cases.

**Watch out.** You cannot satisfy every fairness metric at once when base rates differ. Choose the metric that matches the legal and product context, write down why, and test on groups that matter.

## 17.4 Privacy and data governance

**Definition.** Privacy and data governance control which personal data the system may collect, use, store, share, and delete.

- **PII** (personally identifiable information: name, email, ID, health data) can appear in training data and prompts.
- **GDPR:** lawful basis, purpose limitation, right to access, and right to erasure.
- **Data minimization:** collect and send only what you need. Mask PII before calling an LLM.
- **Right to erasure:** you must be able to delete a user's data from logs, caches, vector stores, and backups.
- **Data residency:** some data must stay in a country or region.
- **Differential privacy:** add noise so outputs do not reveal one person's data.
- **Federated learning:** train on devices without moving raw data to one server.

```mermaid
flowchart LR
    U[User data] --> C{Needed for the task?}
    C -->|no| X[Do not collect]
    C -->|yes| M[Minimise and redact PII before logs and providers]
    M --> P[Process in allowed region]
    P --> S[(Store with retention limit)]
    S --> D[User access or erasure request]
    D --> DEL[Delete from logs, caches, vectors, backups]
```

**Watch out.** Deleting a row from the main database is not enough. The user's text may also live in prompt logs, trace stores, embedding indexes, and caches.

## 17.5 Transparency and explainability

**Definition.** Transparency tells users what the system is and what it cannot do. Explainability shows why a particular output or decision happened.

- **Model card:** model purpose, data, limits, eval results.
- **System card:** how the whole AI product behaves and its limits.
- **SHAP:** feature contributions per prediction (global and local).
- **LIME:** local surrogate explanations.
- **Attention visualization:** shows where a model looked; it is a clue, not proof of reasoning.
- **Chain of thought as explanation:** useful for debugging, but models can produce plausible reasoning that did not cause the answer.

**Watch out.** Explainability is weak for LLMs. Say what you can prove and what you cannot. For high-stakes decisions, use simpler models where explanation matters more than fluency.

## 17.6 Responsible AI in production

**Definition.** Responsible AI in production is the set of controls that keep safety working after launch: moderation, human review, audit logs, incident response, and governance.

- **Content moderation architecture:** pre-screen input, post-screen output, use safety classifiers, and log why a request was blocked.
- **Human-in-the-loop:** required for high-stakes decisions (health, finance, legal, hiring).
- **Audit trails:** log inputs, outputs, model version, prompt version, user, and decisions. Keep them for the required period.
- **Incident response:** detect, contain, notify, fix, and review. Include quality and safety incidents, not only outages.
- **EU AI Act:** risk-based rules (unacceptable, high, limited, minimal risk). High-risk systems need documentation, human oversight, and monitoring.
- **NIST AI RMF:** risk framework with four functions: govern, map, measure, manage.
- Keep documentation ready. Enterprise customers and regulators will ask for it.

**How to run it.** Assign an owner. Keep a risk register. Review red-team results and incidents every quarter. Update the system card after every material change.

## Practice projects (the README lists none for this phase)

- 🟢 **Prompt Injection Test Suite** – 20 attacks against your own RAG/agent app; fix the weak points.
- 🟡 **PII Masking Proxy** – mask personal data before the LLM; keep an audit log.
- 🔴 **Safety & Compliance Pack** – model card, threat model, red-team report, incident playbook, EU AI Act checklist.

## Check yourself

1. Direct vs indirect prompt injection: give an example of each.
2. Name four defenses against prompt injection in a RAG system.
3. What must you delete when a user asks for erasure?
4. What does the EU AI Act require for high-risk systems?
5. What is in a model card?
6. Why is a strong filter on input not enough?
7. Why is chain-of-thought not proof of how a model reached an answer?
