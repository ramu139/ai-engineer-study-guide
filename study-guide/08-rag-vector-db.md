# Phase 8 — RAG & Vector Databases

**Goal:** give an LLM access to private, current data.

**Definition in one line:** RAG (Retrieval-Augmented Generation) finds relevant text in your own data, puts that text in the prompt, and asks the model to answer from it with sources.

> **Animated lab:** open [RAG pipeline](visual-lab.html#rag) to watch a document move from ingestion to a cited answer.

```mermaid
flowchart LR
    subgraph Ingest[Ingestion, offline]
      A[Documents: PDF, DOCX, web] --> B[Load and clean]
      B --> C[Chunk with metadata]
      C --> D[Embed chunks]
      D --> E[(Vector DB + keyword index)]
    end
    subgraph Query[Query, online]
      Q[User question] --> QE[Embed question]
      QE --> R[Retrieve top-k: vector + BM25]
      R --> RR[Rerank]
      RR --> G[Build prompt with context]
      G --> LLM[LLM generates answer]
      LLM --> ANS[Answer with citations]
    end
    E --> R
```

## 8.1 Why RAG exists

**Definition.** RAG is a pattern that separates knowledge from the model. The model supplies language and reasoning; the retrieved context supplies facts.

- LLMs have a knowledge cutoff and do not know your private documents.
- Without context, they hallucinate (make things up).
- **RAG = retrieve relevant text, then generate an answer from it.**
- **RAG vs fine-tuning:** RAG adds *knowledge* and is easy to update; fine-tuning teaches *style, format, or behavior*. Start with RAG.

**Use RAG when** facts change often, answers must cite sources, or data is private.
**Use fine-tuning when** the model must follow a strict format, tone, or task pattern that prompting cannot hold.

**Watch out.** RAG does not guarantee truth. If retrieval returns the wrong chunk, the model can still give a confident wrong answer. You must measure retrieval separately from generation.

## 8.2 Embeddings

**Definition.** An embedding is a dense vector of numbers that represents the meaning of text. Similar text gets vectors that are close together.

- Models: `text-embedding-3-small/large` (OpenAI), `all-MiniLM-L6-v2`, `bge-large` (open source), `embed-english-v3` (Cohere).
- **Dimensions:** more dimensions can improve quality but use more storage and slow search.
- Batch embeddings for speed and cost.
- Similarity: cosine (most common), dot product, Euclidean.
- **Important:** embed queries and documents with the same model. Vectors from different models are not comparable.

**Example.** `king` and `queen` are closer than `king` and `table` in a good embedding space. This is why semantic search can find relevant text even when the exact words differ.

**Watch out.** Normalise vectors if you use dot product as cosine similarity. Check whether your embedding model expects a query prefix or document prefix.

## 8.3 Chunking

**Definition.** Chunking splits documents into smaller pieces that fit the embedding model and the prompt. Each chunk is retrieved as a unit.

Broken retrieval usually starts with bad chunks.

- **Fixed size:** simple, but cuts mid-sentence.
- **Sentence-based:** respects sentence ends.
- **Recursive character splitting:** tries paragraphs → sentences → words (LangChain default, good general pick).
- **Semantic chunking:** split where topic changes (slower, better on long prose).
- **Document-based:** split by headings or sections (best for structured docs).
- **Size vs overlap:** 200–800 tokens with 10–20% overlap is a common start.
- **Metadata:** store source, page, section, title, and tenant. Needed for citations and filters.

**Watch out.** A chunk that starts with "it" or "this policy" may lose its meaning. Add the document title or heading to each chunk. Test several chunk sizes on real questions; bigger is not always better.

## 8.4 Vector databases

**Definition.** A vector database stores embeddings and metadata, then finds the vectors nearest to a query vector.

| DB | Type | Best for |
|---|---|---|
| FAISS | Local library | Prototyping |
| Chroma | Local/cloud | Early projects |
| Pinecone | Managed | Production scale |
| Weaviate | Self-hosted | Metadata filters |
| Qdrant | Self-hosted | Performance |
| LanceDB | Embedded | Serverless |
| pgvector | Postgres extension | Existing Postgres users |
| MongoDB Atlas | Managed | Full-stack apps |
| Supabase | Managed | Postgres + vectors |

**Operations:** insert vectors with metadata; nearest-neighbor search; filtered search (metadata + similarity); **hybrid search** (BM25 keyword + vector); namespaces or collections for tenant isolation.

**HNSW** (Hierarchical Navigable Small World) is the graph index behind most vector databases. It gives fast approximate search and trades a little recall for a large speed gain. Key settings: `M` (links per node) and `ef_search` (search width). Higher `ef_search` gives better recall and slower search.

**Watch out.** Filtering after a global vector search can return too few results for one tenant. Use filtered search or a separate namespace per tenant.

## 8.5 RAG pipeline

**Definition.** A RAG pipeline is the full path from documents to a grounded answer. It has an ingestion path and a query path.

```
Ingest: Load → Clean → Chunk → Embed → Store (with metadata)
Query:  Embed question → Retrieve top-k → Rerank → Prompt → LLM → Answer + sources
```

**Advanced techniques:**
- **HyDE:** ask the LLM for a hypothetical answer, embed that, and retrieve with it.
- **Query expansion / multi-query:** make several versions of the question and retrieve for all.
- **Reranking:** a cross-encoder scores query–chunk pairs and reorders the top results (Cohere Rerank, BGE Reranker). Usually the biggest quality gain after good chunking.
- **Self-querying:** the LLM turns a natural question into a metadata filter plus a query.
- **Contextual compression:** shrink retrieved text to only the relevant parts.
- **Parent document retriever:** search small chunks, then return their larger parent section.
- **Multi-vector:** one document has several embeddings (for example a summary plus chunks).

**Evaluation (RAGAs):**
- **Faithfulness:** is the answer supported by the retrieved context?
- **Answer relevance:** does it answer the question?
- **Context precision:** are the retrieved chunks relevant?
- **Context recall:** did we retrieve everything needed?

**How to debug.** If context recall is low, fix chunking or retrieval. If recall is high but faithfulness is low, fix the prompt or model. Do not change both at once.

## 8.6 Production RAG

**Definition.** Production RAG is the set of controls that keep retrieval fresh, isolated, fast, and safe for real users.

- **Incremental indexing:** add or update new documents without redoing everything.
- **Versioning:** handle updated documents; replace old chunks.
- **Multi-tenant isolation:** separate namespace or tenant filter per customer.
- **Caching:** cache embeddings and query results. Do not share semantic cache across tenants.
- **Monitoring:** track retrieval quality, latency, hit rate, and empty results.
- **Fallback:** answer "I don't know" when context is weak. Add a similarity threshold.

**Watch out.** A document update must delete old chunks. Otherwise the retriever can return both the old and new policy. See [Phase 12, L27](12-mlops-llmops.md#l27-data-and-vector-store-operations) for blue-green re-indexing.

## Projects

- 🟢 **Chat with Your PDF** – Streamlit + LangChain + Chroma.
- 🟡 **Multi-Document Knowledge Base** – PDF/DOCX/TXT/web; BM25 + vector hybrid; citations.
- 🔴 **Enterprise RAG** – multi-tenant namespaces, incremental ingest, HyDE + rerank + compression, RAGAs dashboard, Redis caching.

## Check yourself

1. RAG vs fine-tuning: give one case for each.
2. Why does reranking help if vector search already returned top-k?
3. What is HNSW and what is its trade-off?
4. How do you prove tenant isolation in a multi-tenant RAG?
5. What does low context recall tell you to fix?
6. Why must you never mix embeddings from two models in one index?
