# Phase 3 — Machine Learning Fundamentals

**Goal:** understand classic ML. It teaches evaluation, features, and overfitting. You use those skills every day with LLMs.

**Definition in one line:** machine learning finds patterns in data and uses them to make predictions on new data, instead of following only hand-written rules.

```mermaid
flowchart LR
    D[Collect data] --> S[Split: train / validation / test]
    S --> F[Fit preprocessing on train only]
    F --> T[Train model]
    T --> V[Validate and tune]
    V -->|repeat| T
    V --> TE[Test once, report metrics]
    TE --> SH[Deploy and monitor]
    SH --> D
```

## 3.1 Core ML concepts

**Definition.** Supervised learning learns from labelled examples. Unsupervised learning finds structure without labels. Reinforcement learning learns from rewards.

- **Supervised** (labeled data), **unsupervised** (no labels), **reinforcement** (reward from actions).
- **Train / validation / test split:** train fits the model; validation tunes choices; test estimates real performance once. Never tune on test.
- **Overfitting:** great on train, bad on new data. **Underfitting:** bad on both.
- **Bias–variance tradeoff:** simple models have high bias (miss patterns); complex models have high variance (fit noise).
- **K-fold cross-validation:** split data into K parts; train K times, each with a different test part; average the score. Useful when data is small.
- **Metrics:** accuracy (can lie on imbalanced data), precision (of predicted positives, how many are right), recall (of real positives, how many we found), F1 (harmonic mean of precision and recall), AUC-ROC (ranking quality across thresholds).

**How to pick a metric.** Ask what a false positive costs and what a false negative costs. For fraud, a missed fraud (false negative) may cost more, so recall matters. For spam blocking, a blocked real email is costly, so precision matters.

**Watch out.** A 99% accurate model on a dataset with 1% positives can be useless if it always predicts "not positive". Always compare with a simple baseline.

## 3.2 Linear and logistic regression

**Definition.** Linear regression predicts a number with a straight-line formula. Logistic regression predicts a probability for a class using the sigmoid function.

- **Linear regression** predicts a number: `ŷ = w·x + b`. Solve with a closed-form formula or gradient descent.
- **Logistic regression** predicts a probability: apply sigmoid to `w·x + b`. Classify at 0.5 by default; move the threshold to trade precision for recall.
- Loss: MSE for regression; binary cross-entropy for classification.
- **Regularization:** Ridge (L2) shrinks weights; Lasso (L1) pushes some weights to zero (feature selection).
- Multi-class: one-vs-rest, or softmax regression.

**Why start here.** Linear and logistic regression are fast, easy to explain, and strong baselines. If a complex model cannot beat them, you have a data or metric problem.

## 3.3 Trees and ensembles

**Definition.** A decision tree splits data with yes/no questions. An ensemble combines many models to get a better prediction than one.

- **Decision tree:** asks yes/no questions. Split quality uses Gini impurity or entropy (information gain). Deep trees overfit.
- **Random forest:** many trees on random data and feature subsets, then vote. Reduces variance.
- **Gradient boosting:** trees built one by one, each fixing the last one's errors. XGBoost and LightGBM are the standard tools and often win on tabular data.
- **Feature importance:** which inputs matter. Useful, but can mislead when features are correlated.

```mermaid
flowchart TB
    A[Order value over $200?] -->|yes| B[Account age over 2 years?]
    A -->|no| C[Low risk]
    B -->|yes| D[Review]
    B -->|no| E[High risk]
```

**Watch out.** Feature importance shows correlation inside the model, not proof of cause.

## 3.4 Unsupervised learning

**Definition.** Unsupervised learning finds groups or structure in unlabelled data.

- **K-Means:** pick K centers, assign points, move centers, repeat. You choose K.
- **DBSCAN:** finds clusters of dense points and marks sparse points as noise. You do not choose K.
- **PCA:** rotates data to the directions of most variance and keeps the top ones. This is the door to embeddings and dimensionality reduction.
- **t-SNE / UMAP:** compress high dimensions to 2D for plots. Good for seeing clusters; distances between clusters are not reliable.

**How it works.** Standardize features before K-Means or PCA. Otherwise a large-number feature (revenue) dominates a small-number feature (age).

## 3.5 Hyperparameter tuning

**Definition.** Hyperparameters are settings chosen before training, such as learning rate, tree depth, or number of layers. Tuning searches for good values.

- **Grid search:** try every combination. Slow when there are many settings.
- **Random search:** try random combinations. Usually better for the same budget.
- **Bayesian optimization:** use past results to choose the next try (Optuna).
- Key settings: learning rate, batch size, epochs, tree depth, number of layers.
- **Early stopping:** stop when validation score stops improving.

**Watch out.** Every tuning decision uses the validation set. If you tune on the test set, your final score is optimistic.

## 3.6 ML with Scikit-learn

**Definition.** Scikit-learn is the standard Python library for classic ML. It gives every model the same simple interface.

- API pattern: `fit()` learns, `transform()` changes data, `predict()` outputs.
- `Pipeline([("scaler", StandardScaler()), ("clf", LogisticRegression())])` chains steps and stops data leakage.
- Preprocessors: `StandardScaler` (zero mean, unit variance), `MinMaxScaler` (0–1), `OneHotEncoder` (categories to columns).
- Model selection: `GridSearchCV`, `cross_val_score`.
- Save models with `joblib`.

```python
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import cross_val_score

pipe = Pipeline([("s", StandardScaler()), ("m", LogisticRegression())])
scores = cross_val_score(pipe, X, y, cv=5)
```

**Why a pipeline matters.** The scaler learns mean and standard deviation during `fit`. Inside a pipeline, cross-validation fits the scaler only on each training fold. If you scale the full dataset first, test information leaks into training.

## Projects

- 🟢 **Spam Classifier** – TF-IDF + logistic regression; report precision, recall, and F1.
- 🟡 **Customer Churn Prediction** – full pipeline; compare logistic regression, random forest, and XGBoost; add SHAP explanations.
- 🔴 **AutoML Mini-Framework** – try many models with Optuna; auto-report with confusion matrix and ROC curve.

## Check yourself

1. When is accuracy a bad metric? What do you use instead?
2. Explain overfitting and two ways to reduce it.
3. Why put preprocessing inside a `Pipeline`?
4. What does PCA do, and how does it relate to embeddings?
5. Why is random search often better than grid search?
6. What is the difference between a hyperparameter and a parameter?
