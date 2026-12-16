# Phase 2 — Mathematics & Statistics for AI

**Goal:** understand what happens inside models. You do not need to derive everything. You must understand the ideas.

**Definition in one line:** math is the language of models. Linear algebra moves data, calculus trains models, probability measures uncertainty, optimization finds good weights, and information theory measures surprise.

```mermaid
flowchart LR
    A[Data as vectors and matrices] --> B[Model: y = f Wx + b]
    B --> C[Loss: how wrong is the output?]
    C --> D[Gradient: which way to change weights?]
    D --> E[Optimizer: update weights]
    E --> B
    C --> F[Probability: judge uncertainty and quality]
    F --> G[Information theory: cross-entropy and KL]
    G --> C
```

## 2.1 Linear Algebra

**Definition.** Linear algebra studies vectors (lists of numbers) and matrices (2D grids of numbers) and how they transform data.

**Vectors** are lists of numbers. They can be points or directions.

- Add vectors and multiply by a scalar.
- **Dot product** `a·b = Σ aᵢbᵢ`. Big when vectors point the same way. It measures similarity.
- **Norm** = length. L1 = sum of absolute values; L2 = square root of sum of squares.
- **Unit vector** = vector divided by its length. Normalization makes lengths comparable.
- **Cosine similarity** = dot product of unit vectors = `cos(θ)`. Range −1 to 1. This is how embeddings are compared.
- **Orthogonal** vectors have dot product 0. No shared direction.

**Matrices** are 2D arrays. They transform vectors.

- Add matrices and multiply by a scalar.
- Matrix product `A @ B`: rows of A dot columns of B. Order matters.
- Element-wise product (`*` in NumPy) is different from matrix product.
- Identity matrix leaves a vector unchanged. Inverse `A⁻¹` undoes A when it exists.
- Determinant shows volume scaling; 0 means no inverse (singular).
- Rank = number of independent directions. Low rank means redundant information.

**In ML:**
- Linear transformation: `y = Wx + b`.
- Solve `Ax = b`; with more equations than unknowns, use **least squares** to find the closest answer.
- Trace = sum of diagonal entries.

**Decompositions:**
- **Eigenvector:** a direction unchanged by a matrix, only scaled. The scale is its **eigenvalue**.
- **PCA** finds directions with the largest variance, which are the top eigenvectors of the data covariance.
- **SVD** splits a matrix into `U Σ Vᵀ`. It powers compression, recommenders, and dimensionality reduction.

**Watch out.** Cosine similarity ignores vector length. That is usually good for text embeddings, but if length carries meaning (for example confidence or magnitude), normalize with care.

## 2.2 Calculus

**Definition.** Calculus measures how a function changes. In ML, it tells us how changing a weight changes the loss.

- **Derivative** = rate of change = slope of the tangent.
- Rules: power, product, chain rule `(f(g(x)))' = f'(g(x))·g'(x)`.
- Derivatives of `log`, `exp`, and `sigmoid`.
- Minimum, maximum, saddle point: places where the slope is 0.
- Second derivative tells concavity: curving up (convex) or down (concave).

**Multivariable:**
- **Partial derivative:** change in one variable while others stay fixed.
- **Gradient** = vector of partial derivatives. It points uphill. To minimize, step the other way.
- **Jacobian** = matrix of first derivatives of a vector function.
- **Hessian** = matrix of second derivatives.
- **Constrained optimization:** minimize a loss while satisfying a rule (used in fairness constraints and policy limits).

**Chain rule in ML:** backpropagation is the chain rule applied across layers in reverse. A **computational graph** records operations in the forward pass so they can be reversed in the backward pass.

**Derivatives you should know:**
- Sigmoid: `σ(x) = 1/(1+e⁻ˣ)`, derivative `σ(x)(1−σ(x))`.
- ReLU: `max(0, x)`, derivative 0 or 1.
- Softmax + cross-entropy has a simple gradient: predicted probability minus true label.
- MSE loss `(ŷ − y)²`: gradient `2(ŷ − y)`.

```mermaid
flowchart LR
    X[Input x] --> W[Multiply by weight]
    W --> Z[Add bias]
    Z --> ACT[Activation]
    ACT --> Y[Prediction]
    Y --> L[Loss]
    L -. gradient via chain rule .-> ACT
    ACT -.-> Z
    Z -.-> W
```

## 2.3 Probability & Statistics

**Definition.** Probability measures uncertainty. Statistics uses samples to estimate facts about a larger population.

- **Sample space, events.** Joint `P(A, B)`, marginal `P(A)`, conditional `P(A|B)`.
- **Independence:** `P(A, B) = P(A)P(B)`.
- **Law of total probability:** `P(B) = Σ P(B|Aᵢ)P(Aᵢ)`.
- **Bayes' theorem:** `P(A|B) = P(B|A)P(A)/P(B)`. Prior, likelihood, posterior. Naive Bayes uses it for text classification.

**Random variables:** discrete → PMF, continuous → PDF; both have a CDF. Expected value is a weighted average; variance is spread; covariance and correlation show how two variables move together.

**Distributions:** Bernoulli (one coin flip), Binomial (n flips), Gaussian (natural noise), Uniform, Poisson (counts), Exponential (waiting time), Multinomial (word counts in NLP).

**Key ideas:**
- Central Limit Theorem: sums of many independent variables look Gaussian.
- Law of Large Numbers: with more samples, the sample average approaches the true average.
- **MLE** picks parameters that make the data most likely. **MAP** adds a prior (regularization).
- **Entropy** `H = −Σ p log p` measures uncertainty.
- **Cross-entropy** is the standard classification loss.
- **KL divergence** measures how one distribution differs from another. Used in VAEs, distillation, RLHF.

**Watch out.** Correlation is not causation. A model that learns "umbrella → rain" is not causing rain, and a feature that correlates with a label in training may fail when the world changes.

## 2.4 Optimization

**Definition.** Optimization is the process of changing model weights to make the loss as small as possible.

- Loss function = how wrong the model is. Training = minimize it.
- Convex = one valley; non-convex = many valleys and saddles (deep nets).
- **Gradient descent:** `θ ← θ − α∇L(θ)`. `α` is the learning rate.
  - Too large: overshoots and diverges. Too small: very slow.
  - Batch GD uses all data; SGD uses one sample; mini-batch uses a few (normal case).
- **Optimizers:** Momentum (smooth steps), RMSProp (per-parameter step size), Adam (combines both; default choice).
- **Schedules:** step decay, cosine annealing, warmup.
- **Problems:** vanishing gradients (early layers learn nothing), exploding gradients (clip them), saddle points, flat regions.
- **Regularization:** L2 (weight decay), L1 (sparsity), dropout, early stopping.

```mermaid
flowchart TB
    S[Start with random weights] --> F[Forward pass: compute loss]
    F --> B[Backward pass: compute gradients]
    B --> C{Gradient too large?}
    C -->|yes| CLIP[Clip gradient]
    C -->|no| U[Update weights: θ = θ - α × gradient]
    CLIP --> U
    U --> E{Validation score stopped improving?}
    E -->|no| F
    E -->|yes| STOP[Early stopping]
```

**Watch out.** A learning rate that works at batch size 32 may fail at batch size 256. When you change batch size, re-tune the learning rate.

## 2.5 Information theory

**Definition.** Information theory measures how surprising data is and how different two probability distributions are.

- **Entropy** `H(X) = −Σ p(x) log p(x)` – average surprise. A fair coin has 1 bit; a certain event has 0.
- **Cross-entropy loss** – the usual loss for classification and language modeling (next-token prediction). It rewards giving high probability to the correct token.
- **KL divergence** – how far one distribution is from another. Zero when the two are identical.
- **Mutual information** – how much one variable tells you about another.
- Bits use log base 2; nats use log base e.

**Why this matters for AI engineers**
- Embeddings rely on dot product and cosine similarity.
- LLM training minimizes cross-entropy.
- Fine-tuning and RLHF use KL divergence to stop the model from drifting too far.
- LoRA uses low-rank matrix factorization (linear algebra).
- Perplexity is `exp(cross-entropy)`. It is the average number of plausible next tokens; lower is better.

## Projects

- 🟢 **Cosine Similarity Search** – NumPy cosine similarity + a mini semantic search; plot the vectors.
- 🟡 **Gradient Descent Visualizer** – regression from scratch; compare SGD, Adam, RMSProp.
- 🔴 **Neural Network from Scratch** – pure NumPy; MNIST >95%.

## Check yourself

1. Why is cosine similarity used for embeddings instead of raw dot product?
2. What does the gradient point toward, and which direction do we step?
3. What is the difference between MLE and MAP?
4. Why is cross-entropy the natural loss for next-token prediction?
5. What does the learning rate control?
6. What does KL divergence measure, and where is it used in LLM training?
