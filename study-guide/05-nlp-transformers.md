# Phase 5 — NLP & Transformers

**Goal:** understand how text becomes tokens, vectors, and transformer outputs.

**Definition in one line:** NLP turns human language into numbers a model can process. Transformers use attention to connect every token with every other token.

```mermaid
flowchart LR
    T[Raw text] --> TOK[Tokenizer: tokens + IDs]
    TOK --> E[Embedding lookup + positional info]
    E --> A[Multi-head self-attention: Q, K, V]
    A --> R[Add and LayerNorm]
    R --> F[Feed-forward network]
    F --> R2[Add and LayerNorm]
    R2 --> L[Linear + softmax over vocabulary]
    L --> N[Next-token probabilities]
```

## 5.1 Text preprocessing

**Definition.** Text preprocessing cleans and splits raw text into units a model or search index can use.

- **Tokenization:** split text into words, subwords, or characters.
- Lowercase, remove punctuation, and normalize whitespace when the task allows it.
- **Stopwords** (the, is, in): remove for keyword tasks; keep for meaning and LLMs.
- **Stemming** cuts words to a root (running → run, crudely). **Lemmatization** uses a dictionary (better, slower).
- Sentence segmentation: split into sentences.
- Handle URLs, emails, and hashtags. Always read and write UTF-8.
- Unicode normalization (`unicodedata.normalize`) helps match visually identical text with different byte encodings.

**Watch out.** Aggressive cleaning can destroy meaning. "not good" becomes "good" if you remove stopwords. For LLMs, send the original text and let the tokenizer do its job.

## 5.2 Classical text representation

**Definition.** Classical representations turn text into sparse numeric vectors based on word counts or weights, not learned meaning.

- **Bag of Words (BoW):** word counts; ignores order.
- **TF-IDF:** term frequency × inverse document frequency. Common words get lower weight. Still a strong baseline for search and spam filters.
- **N-grams:** groups of N words to capture short context.
- **One-hot:** a vector with one 1. Huge and sparse at scale.
- **Sparse** (BoW, TF-IDF) vs **dense** (embeddings) representations.
- **Cosine similarity** compares two TF-IDF vectors.

**Watch out.** In TF-IDF, fitting the vectorizer on all text (including test data) leaks vocabulary. Fit it only on training data.

## 5.3 Word embeddings

**Definition.** A word embedding is a dense vector for a word. Words used in similar contexts get similar vectors.

- Dense vectors where similar words are close.
- **Word2Vec:** Skip-gram (predict context from word) and CBOW (predict word from context).
- **GloVe:** uses global word co-occurrence counts.
- **FastText:** adds subword info and handles unseen words.
- Similarity via cosine. Famous property: `king − man + woman ≈ queen`.
- **Static** embeddings give one vector per word. **Contextual** embeddings (BERT, GPT) change with the sentence: "bank" in "river bank" vs "bank account".
- **OOV** means out-of-vocabulary: a word the model never saw. FastText and subword tokenizers reduce this problem.

## 5.4 Subword tokenization

**Definition.** Subword tokenization splits text into common pieces (whole words or word fragments). It can represent any text with a bounded vocabulary.

- **BPE** (Byte Pair Encoding): merges frequent character pairs. Used by GPT and `tiktoken`.
- **WordPiece:** used by BERT.
- **SentencePiece:** used by T5 and LLaMA. It treats text as a raw byte/character stream and can handle spaces.
- **Special tokens:** `[CLS]` (classifier input), `[SEP]` (separator), `[PAD]`, `[MASK]`, `<bos>`, `<eos>`.
- Text → token IDs (integers) → embeddings.
- **Vocabulary size trade-off:** a larger vocab gives shorter sequences but a bigger embedding table.

**Why it matters for cost.** Billing uses tokens, not words. English is often about 4 characters per token, but code, numbers, and other languages can use more tokens per word. Count with the real tokenizer.

## 5.5 Transformer architecture (master this)

**Definition.** A transformer is a neural network layer stack built around self-attention and feed-forward layers. Self-attention lets each token weigh information from other tokens.

- Transformers replaced RNNs because they process all tokens in parallel and connect any two positions directly.
- **Self-attention:** each token creates a Query, Key, and Value vector.
- **Attention formula:** `softmax(QKᵀ / √d_k) · V`. Scores show how much each token attends to others; `√d_k` keeps scores stable.
- **Multi-head attention:** several attention heads run in parallel and learn different relations (syntax, coreference, position).
- **Positional encoding:** adds order information, because attention alone has no order.
- **Feed-forward sublayer:** a small MLP applied to each position. In many models its hidden size is 4× the model dimension.
- **Layer norm + residual connections** stabilize deep stacks.
- **Three shapes:**
  - Encoder-only (BERT): sees both sides; good for understanding (classification, NER, QA).
  - Decoder-only (GPT): causal mask hides future tokens; good for generation.
  - Encoder-decoder (T5): encoder reads input, decoder writes output; good for translation and summarization.
- **Causal masking:** set future attention scores to −∞ before softmax, so token i only sees tokens ≤ i.

```mermaid
flowchart TB
    X[Token embeddings + position] --> QKV[Compute Q, K, V per head]
    QKV --> S[Attention scores: Q x K^T / sqrt d]
    S --> M{Masked? Decoder: hide future positions}
    M --> SM[Softmax]
    SM --> W[Weighted sum of V]
    W --> O[Output projection]
    O --> ADD[Add input + LayerNorm]
    ADD --> FF[Feed-forward: Linear, GELU, Linear]
    FF --> ADD2[Add + LayerNorm]
    ADD2 --> OUT[To next block or output head]
```

**Watch out.** Attention cost grows with the square of sequence length (before optimizations). Doubling context length can cost about four times the attention compute and much more KV-cache memory.

## 5.6 Language modeling

**Definition.** Language modeling assigns a probability to the next token given the previous tokens. Training pushes the probability of the real next token higher.

- Goal: learn `P(next token | previous tokens)`.
- **Autoregressive:** predict one token, append it, repeat (GPT).
- **Masked LM:** predict masked tokens from both sides (BERT).
- **Perplexity** = exp(cross-entropy). Lower is better.
- **Sampling controls:**
  - Temperature: low = focused and safe; high = random and creative. `temperature → 1` uses the raw distribution; higher flattens it.
  - Top-k: sample from the k most likely tokens.
  - Top-p (nucleus): sample from the smallest set whose probability sums to p.
  - Greedy = always pick the top token. Beam search = keep several paths.

**Watch out.** Temperature 0 is not a promise of identical outputs across providers or runs. Batched GPU math and model updates can still change a token.

## 5.7 Key pretrained models

**Definition.** Pretrained models are large networks trained on broad data. You use them directly, adapt them with prompts, or fine-tune them.

| Model | Type | Best for |
|---|---|---|
| BERT | Encoder-only | Classification, NER, QA |
| GPT-4 / GPT-5 class | Decoder-only | Chat, reasoning, generation |
| Claude | Decoder-only | Long context, coding, careful writing |
| Gemini | Multimodal decoder-era family | Text + image + audio + video |
| T5 | Encoder-decoder | Seq2seq tasks |
| LLaMA 3 | Decoder-only | Open-weight fine-tuning |
| Mistral 7B | Decoder-only | Efficient inference |
| Qwen | Decoder-only | Multilingual and coding |

**Watch out.** Model names and versions change. Your guide should care about model families and selection criteria, not a fixed ranking. Check context limits, price, tool support, and data policy before you choose.

## 5.8 NLP evaluation

**Definition.** NLP evaluation measures output quality. Different tasks need different metrics.

- **Classification:** accuracy, precision, recall, F1.
- **Translation:** BLEU – compares n-gram overlap with reference translations. Cheap but can miss paraphrases.
- **Summarization:** ROUGE – measures overlap with reference summaries.
- **Language models:** perplexity – how surprised the model is by held-out text.
- **Semantic similarity:** BERTScore – compares meaning with embeddings.
- **QA:** Exact Match (EM) and token-level F1.
- **Human evaluation:** the standard for open-ended quality; use a written rubric and more than one rater where possible.

**Watch out.** BLEU and ROUGE reward similarity to one reference, not truth. For open answers, pair automatic metrics with human or judge scores and examples.

## 5.9 Python libraries

**Definition.** These libraries provide ready-made tokenizers, models, datasets, and metrics so you do not rebuild common NLP steps.

`NLTK` (classic teaching), `spaCy` (fast production NLP), `transformers` + `datasets` (HuggingFace), `sentence-transformers` (embeddings), `tiktoken` (OpenAI tokenizer), `evaluate` (metrics).

```python
from transformers import AutoTokenizer, AutoModel
tok = AutoTokenizer.from_pretrained("bert-base-uncased")
model = AutoModel.from_pretrained("bert-base-uncased")
ids = tok("hello world", return_tensors="pt")
out = model(**ids)
```

## Projects

- 🟢 **NER Pipeline** – spaCy entities + Streamlit UI.
- 🟡 **Semantic Search Engine** – embed 10,000 passages with sentence-transformers + FAISS.
- 🔴 **Fine-tune BERT** – multi-label classification, class imbalance, FastAPI deployment.

## Check yourself

1. Why do we use subword tokenization instead of whole words?
2. Write the attention formula and explain each part.
3. Encoder-only vs decoder-only vs encoder-decoder: name one task for each.
4. With top-p sampling, what happens when p is 0.1 vs 0.95?
5. Why is TF-IDF still a strong baseline for search?
6. Why does a longer context window cost more than linear time?
