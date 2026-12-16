# Phase 9 — AI Agents & Agentic Systems

**Goal:** build systems that reason, plan, and act.

**Definition in one line:** an agent is a model that runs in a loop, chooses tools, reads the results, and decides the next step toward a goal.

> **Animated lab:** open [Agent loop](visual-lab.html#agent) to watch a plan, a tool call, an observation, and a budget stop.

```mermaid
flowchart LR
    G[User goal] --> P[Plan next step]
    P --> D{Need a tool?}
    D -->|yes| T[Call tool with JSON args]
    T --> V{Result valid?}
    V -->|no| E[Return error to model]
    E --> P
    V -->|yes| O[Observe result]
    O --> B{Budget or loop limit hit?}
    B -->|no| P
    B -->|yes| H[Stop or ask human]
    D -->|no| A[Answer or approve write action]
    A --> F[Final answer with sources]
```

## 9.1 What is an agent

**Definition.** An agent is an LLM plus tools, memory, and planning. It decides the next step at run time.

- A **chain** follows fixed steps. An **agent** decides the next step at run time.
- Types: ReAct, Plan-and-Execute, Multi-agent.
- Use an agent when the path is unknown and the task needs tools or decisions. Use a chain or a plain prompt when the steps are fixed.
- Agents cost more and fail in new ways.

**Risks:** high cost, hallucinated actions, infinite loops, unsafe actions.

**When not to use an agent.** If the workflow is known, write the workflow. An agent adds variables you must test. Start with a fixed workflow and add autonomy only where it helps.

## 9.2 Components

**Definition.** The four moving parts are tools (actions), memory (what to remember), planning (what to do next), and the model (reasoning).

**Tools:** web search (Tavily, SerpAPI, Bing), code interpreter, calculator, database query, file read/write, API calls, web scraping, calendar/email via MCP.

**Memory:**
- In-context: recent messages in the prompt.
- External: vector store of past interactions.
- Entity: facts about people and things mentioned.
- Summary: compress older turns.
- Episodic: specific past events.

**Planning:**
- **ReAct:** Thought → Action → Observation loop.
- **Plan-and-Execute:** make a full plan first, then run steps.
- **Tree of Thoughts:** branch and compare reasoning paths.
- **MRKL:** route to reasoning modules, knowledge sources, and tools.

**Watch out.** Memory is not free. Every remembered token costs money and can distract the model. Retrieve only what the current task needs.

## 9.3 Function calling / tool use

**Definition.** Function calling lets the model ask your code to run a named function with structured arguments. Your code runs the tool, not the model.

**Flow:**
1. Describe tools as JSON schemas (name, description, parameters).
2. Send the prompt and tools to the model.
3. The model returns a tool call with arguments.
4. Your code validates arguments and runs the tool.
5. Send the tool result back; the model continues.

OpenAI and Anthropic both support this with slightly different formats. Models can request parallel tool calls.

**Robust tool systems:**
- Validate inputs against the schema and against business rules.
- Catch tool errors and return them as text to the model so it can retry or replan.
- Set timeouts and limit retries.
- Authorize: some tools need user permission.
- **Sandbox code execution** (Docker, no network, resource limits).
- Never let model output pick raw SQL, hosts, or credentials.

**Watch out.** A model can invent an argument that is valid JSON but harmful, such as a refund amount of $5,000. Schema checks are not enough; check limits and permissions in code.

## 9.4 Multi-agent systems

**Definition.** A multi-agent system uses several agents, each with its own role, instructions, or tools, and coordinates them toward one goal.

**Patterns:**
- Supervisor → workers (hierarchical).
- Peer-to-peer (collaborative).
- Pipeline (sequential specialists).
- Adversarial (generator + critic).

**LangGraph for multi-agent:** shared state graph, conditional edges for routing, parallel branches, human-in-the-loop checkpoints, and streaming.

**Use cases:** code review (writer + reviewer + tester), research (planner + researcher + synthesizer), support (classifier + specialist + escalation).

**Watch out.** More agents do not automatically mean better answers. Each hand-off can lose context or add cost. Measure each agent's contribution.

## 9.5 Agentic AI for research agents

**Definition.** Agentic AI is the set of design principles that let an agent work toward a goal with limited human input. A research agent is a common example.

**Agentic principles:**
- **Autonomy:** the agent makes decisions without a human approving every step.
- **Goal-directedness:** it works toward a specified objective and success test.
- **Persistence:** it keeps state across steps and interactions.
- **Adaptability:** it changes its plan based on tool results and feedback.

**Production agentic systems:**
- **Task decomposition:** break a complex goal into subtasks.
- **Progress tracking:** know which steps are done and which failed.
- **Error recovery:** retry, replan, or stop with a clear reason.
- **Human escalation:** pause and ask when confidence is low or the action is risky.
- **Audit trails:** log every decision, tool call, argument, and result.

**Safety in agents:**
- Confirm irreversible actions (payments, deletes, emails).
- Limit scope: define which tools and data each agent can touch.
- Cost cap per run: max steps, tokens, and dollars.
- Sandbox code execution.
- Validate inputs and outputs.

**Research-agent example.** For a research question, the agent decomposes it into sub-questions, searches the web and an internal knowledge base, reads papers, synthesizes findings, and writes a structured report with citations, confidence scores, and human approval checkpoints.

```mermaid
flowchart TB
    Q[Research question] --> P[Planner: split into sub-questions]
    P --> R1[Researcher 1: web + papers]
    P --> R2[Researcher 2: internal KB]
    R1 --> S[Synthesizer: merge, cite, score confidence]
    R2 --> S
    S --> H{Human approval checkpoint}
    H -->|approve| F[Final report]
    H -->|change| P
```

## Projects

- 🟢 **ReAct Agent with Web Search** – Tavily + calculator + date tools.
- 🟡 **Code Review Agent** – Reviewer, Improver, and Tester in LangGraph; sandboxed tests.
- 🔴 **Autonomous Research Agent** – decompose question, search web + KB, read, cite, confidence score, approval checkpoint, report.

## Check yourself

1. When is a fixed chain better than an agent?
2. Write the five steps of a tool-call loop.
3. What are the three main safety controls for an agent?
4. What problem does plan-and-execute solve that ReAct does not?
5. Why must tool errors be returned to the model?
6. What is the difference between autonomy and unlimited freedom for an agent?
