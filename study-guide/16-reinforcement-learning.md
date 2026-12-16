# Phase 16 — Reinforcement Learning for AI Engineers

**Goal:** understand RL enough to work with RLHF, PPO, DPO, and agent training.

**Definition in one line:** reinforcement learning (RL) trains an agent to take actions that maximize cumulative reward through trial and error. In LLMs, the "action" is generating tokens and the "reward" comes from people or an AI judge.

```mermaid
flowchart LR
    S[State s] --> A[Policy π chooses action a]
    A --> E[Environment]
    E --> R[Reward r and next state s']
    R --> U[Update policy: make good actions more likely]
    U --> S
```

## 16.1 RL fundamentals

**Definition.** RL is learning from feedback. The agent is not told the correct action; it learns which actions lead to higher long-term reward.

- **MDP (Markov Decision Process):** states, actions, transitions, rewards, discount factor.
- **Agent** acts in an **environment**, sees **state**, takes **action**, gets **reward**.
- **Policy** `π(a|s)`: what to do in each state. This is what we train.
- **Value function** `V(s)`: expected total future reward from a state.
- **Q-function** `Q(s, a)`: expected total future reward from taking an action in a state.
- **Exploration vs exploitation:** try new actions vs use the best known one (epsilon-greedy, UCB).
- **Discount factor γ:** how much future rewards count (0–1). γ close to 1 means far-future rewards matter.

**Watch out.** A reward function is a specification. If it is incomplete, the agent finds the loophole (reward hacking). More reward is not proof of better behaviour.

## 16.2 Value-based methods

**Definition.** Value-based methods learn how good each state or state-action pair is, then choose the action with the highest value.

- **Q-learning:** learn `Q(s, a)` from rewards; pick the best action. It can learn off-policy (from old experience).
- **DQN (Deep Q-Network):** Q-learning with a neural network, replay buffer, and target network. The replay buffer breaks correlation between consecutive samples; the target network stabilizes targets.
- **Extensions:** Double DQN (less overestimation), Dueling DQN (separate state value and advantage), prioritized experience replay (learn more from surprising transitions).

**Watch out.** Q-learning works well with discrete actions. For continuous actions, use policy-based methods.

## 16.3 Policy-based methods

**Definition.** Policy-based methods learn the policy directly, so they can handle continuous actions and stochastic strategies.

- **REINFORCE:** increase the probability of actions that led to high reward (policy gradient). High variance.
- **Actor-Critic:** actor picks actions, critic estimates value to reduce noise.
- **PPO (Proximal Policy Optimization):** clipped updates keep the new policy close to the old. Stable and popular; used in RLHF.
- **GRPO (Group Relative Policy Optimization):** compares a group of answers to each other; no value model needed. Used for reasoning models.

**Watch out.** PPO has many moving parts: policy, value model, reward model, KL penalty, clipping, and rollouts. Tune on a small task before a full model.

## 16.4 RL for LLMs (RLHF and beyond)

**Definition.** RLHF (Reinforcement Learning from Human Feedback) is a pipeline that aligns a language model with human preferences using a learned reward model.

```mermaid
flowchart LR
    A[1. SFT: demonstrations] --> B[2. Reward model: human A vs B preferences]
    B --> C[3. PPO: LLM generates, reward model scores]
    C --> D[KL penalty keeps LLM near SFT model]
    D --> E[Aligned model]
    S[Alternative: DPO] -->|chosen vs rejected pairs| E
```

**RLHF pipeline:**
1. **SFT:** fine-tune on good demonstrations.
2. **Reward model:** train on human preferences (A vs B answers).
3. **PPO:** optimize the LLM to maximize reward, with a **KL penalty** to the SFT model to stop it drifting and hacking the reward.

**Other methods:**
- **DPO (Direct Preference Optimization):** trains directly on chosen/rejected pairs. No reward model and no PPO. Simpler and widely used.
- **RLAIF:** AI feedback instead of human labels.
- **Constitutional AI:** the model critiques itself using written principles (Claude).
- **PRM (Process Reward Model):** scores each reasoning step.
- **ORM (Outcome Reward Model):** scores only the final answer.
- **Reward hacking:** the model finds a trick that scores high without solving the task. The KL penalty and good evals reduce it.

| Method | Needs reward model? | Needs PPO? | Data |
|---|---|---|---|
| RLHF (PPO) | Yes | Yes | Prompt → human comparisons |
| DPO | No | No | Chosen/rejected pairs |
| RLAIF | Judge model | Often | AI-labelled preferences |
| GRPO | No (relative scores) | No | A group of answers per prompt |

**Watch out.** Preference labels reflect the labelers' values and blind spots. Document who labelled the data, the guidelines, and agreement rates.

## 16.5 Multi-agent RL

**Definition.** Multi-agent RL trains several agents that interact, either to cooperate toward a shared reward or to compete.

- **Cooperative** (shared reward) vs **competitive** (zero-sum) agents.
- **Game theory basics:** Nash equilibrium (no player gains by changing alone), mixed strategies (randomize to avoid being exploited).
- **Self-play:** agents improve by playing against themselves. Works for games such as chess and Go.
- **Communication:** agents learn messages to share information. Messages can drift into codes humans cannot read.
- **Uses:** robotics, game AI, negotiation, and some tool-using agent training.

**Watch out.** Adding agents makes the learning environment non-stationary: each agent's best response changes as others learn. Training is less stable than single-agent RL.

## Projects

- 🟢 **CartPole Agent** – Q-learning and PPO on CartPole; compare convergence.
- 🟡 **Reward Model** – train on preference pairs with Bradley–Terry loss (PyTorch + TRL).
- 🔴 **DPO Fine-tuning Pipeline** – preference dataset → DPO on a 7B model → compare to SFT baseline.

## Check yourself

1. What do policy, value, and Q-function predict?
2. Why does PPO clip the update?
3. What is the reward model trained on in RLHF?
4. How does DPO avoid PPO and the reward model?
5. What is reward hacking and how is it controlled?
6. Why does multi-agent RL make training less stable?
