# Phase 14 — SQL & Databases for AI Engineers

**Goal:** query data with confidence and design schemas that support AI systems.

**Definition in one line:** SQL is the language for asking questions of relational data. AI apps use databases for users, chats, usage, prompts, and embeddings.

```mermaid
flowchart LR
    Q[SQL query] --> P[Parser]
    P --> PL[Planner: choose indexes and joins]
    PL --> EX[Execute operators:<br/>scan, filter, join, aggregate]
    EX --> B[(Buffer / cache)]
    EX --> S[Result set]
    S --> APP[API or analytics dashboard]
    IDX[(Indexes: B-tree, HNSW for vectors)] -. speed up .-> EX
```

## 14.1 Core SQL

**Definition.** Core SQL selects, filters, joins, groups, and sorts rows in tables.

- `SELECT ... FROM ... WHERE ... ORDER BY ... LIMIT ... DISTINCT`.
- Filters: `AND`, `OR`, `NOT`, `IN`, `BETWEEN`, `LIKE`, `IS NULL`.
- **Joins:** `INNER` (matches only), `LEFT` (all left rows + matches), `RIGHT`, `FULL OUTER`, `SELF` (a table joined to itself).
- `GROUP BY` makes groups; `HAVING` filters groups. `WHERE` filters rows before grouping.
- Aggregates: `COUNT`, `SUM`, `AVG`, `MIN`, `MAX`.

```sql
SELECT user_id, SUM(tokens) AS tokens, SUM(cost) AS cost
FROM usage
WHERE created_at >= NOW() - INTERVAL '30 days'
GROUP BY user_id
HAVING SUM(cost) > 10
ORDER BY cost DESC;
```

**Watch out.** `COUNT(*)` counts rows; `COUNT(column)` skips NULLs. `NULL = NULL` is not true in SQL; use `IS NULL` or `IS DISTINCT FROM`.

## 14.2 Advanced SQL

**Definition.** Advanced SQL uses named subqueries, window functions, recursive queries, and conditionals to answer more complex questions without messy loops.

- **CTE:** `WITH recent AS (...) SELECT ...` – a named subquery for readability.
- **Window functions:** `ROW_NUMBER()`, `RANK()`, `DENSE_RANK()`, `LAG()`, `LEAD()`. They compute across related rows without collapsing them.
- `PARTITION BY` splits rows into groups for a window function (unlike `GROUP BY`, rows stay separate).
- Running totals: `SUM(x) OVER (ORDER BY day)`.
- **Recursive CTE:** walks trees and hierarchies, such as an agent workflow or a category tree.
- **Subqueries:** correlated (depends on the outer row) vs non-correlated (independent).
- `CASE WHEN` for conditionals; `COALESCE(a, b)` returns the first non-null.

```sql
SELECT user_id, day,
       SUM(tokens) OVER (PARTITION BY user_id ORDER BY day) AS running_tokens
FROM usage;
```

```mermaid
flowchart TB
    A[Daily rows] --> B[PARTITION BY user_id]
    B --> C[ORDER BY day]
    C --> D[SUM OVER: running total per user]
    D --> E[One output row per input row]
```

**Watch out.** `RANK()` leaves gaps after ties (1, 1, 3). `DENSE_RANK()` does not (1, 1, 2). `ROW_NUMBER()` always gives a unique number but the order inside ties is arbitrary unless you add a tie-breaker.

## 14.3 AI-specific SQL patterns

**Definition.** AI SQL patterns turn raw event data into features and search vectors.

- **Feature engineering:** ratios, rolling averages (`AVG(...) OVER (ROWS BETWEEN 6 PRECEDING AND CURRENT ROW)`).
- **Pivoting** wide tables into features.
- **Sampling:** `ORDER BY RANDOM() LIMIT n` (fine for small tables; expensive on huge tables).
- **JSON columns:** `data->>'key'` in Postgres, `JSON_EXTRACT` in MySQL.
- **pgvector:** stores embeddings in a Postgres column and does vector similarity search in SQL.

```sql
CREATE EXTENSION vector;
CREATE TABLE docs (id serial, content text, embedding vector(1536));
CREATE INDEX ON docs USING hnsw (embedding vector_cosine_ops);
SELECT content FROM docs ORDER BY embedding <=> '[0.1,0.2,...]' LIMIT 5;
```

**pgvector operators:** `<=>` = cosine distance, `<->` = L2 (Euclidean) distance, `<#>` = negative inner product. The smaller the distance, the closer the vector. Set `hnsw.ef_search` to tune recall vs speed.

**Watch out.** An HNSW index needs the same operator class as your query operator. A cosine index (`vector_cosine_ops`) will not serve an L2 query well. Match them.

## 14.4 Schema design for AI apps

**Definition.** Schema design for AI apps means choosing tables, keys, indexes, and tenant isolation for conversations, prompts, usage, and documents.

Common tables: `users`, `api_keys`, `conversations`, `messages`, `usage` (tokens and cost), `documents`, `chunks` with embeddings, `prompt_versions`, `ab_tests`.

```mermaid
erDiagram
    USERS ||--o{ CONVERSATIONS : owns
    USERS ||--o{ API_KEYS : holds
    USERS ||--o{ USAGE : generates
    CONVERSATIONS ||--o{ MESSAGES : contains
    DOCUMENTS ||--o{ CHUNKS : splits_into
    PROMPT_VERSIONS ||--o{ MESSAGES : produced_with
    MESSAGES ||--o{ USAGE : costs
    USERS ||--o{ DOCUMENTS : owns
```

- Index foreign keys and filter columns (`user_id`, `created_at`).
- Add a `tenant_id` column to every tenant-owned table and filter on it.
- Partition big logs by time.
- Store metadata on chunks (source, page, section) for citations and filters.
- Use JSONB for flexible metadata, but keep fields you filter on in real columns with indexes.
- Migration tools: Alembic (Python).
- Keep costs as integer micro-dollars or `NUMERIC`, not floating point, if bills must add up exactly.

**Watch out.** An index on `tenant_id` alone is often weak. A composite index such as `(tenant_id, created_at)` fits tenant-filtered queries better.

## 14.5 NoSQL for AI

**Definition.** NoSQL databases trade some relational guarantees for flexible data models, easy horizontal scale, or very low latency.

- **Redis:** session state, caching, rate limits, pub/sub for streaming. Data lives in memory (with persistence options).
- **MongoDB:** flexible document storage for AI outputs and chat logs.
- **DynamoDB:** serverless, high throughput, key-based access at scale.
- **Rule:** use SQL when you need joins, transactions, and consistency; use NoSQL for cache, sessions, or very high write volume with simple lookups.
- **Vector stores** are another special case: see [Phase 8](08-rag-vector-db.md).

**Watch out.** "Flexible schema" does not mean "no schema". Define the document shape and validate it in code. Otherwise old and new records silently conflict.

## Projects

- 🟢 **AI Usage Analytics Dashboard** – queries for cost per user, top features, error rates.
- 🟡 **pgvector Semantic Search** – embeddings + metadata in Postgres with an HNSW index.
- 🔴 **Complete DB Architecture** – multi-tenant schema: users, conversations, tokens, embeddings, prompt versions, A/B tests, migrations, indexes.

## Check yourself

1. WHERE vs HAVING: what is the difference?
2. `PARTITION BY` in a window function: what does it do?
3. How does pgvector search find similar vectors?
4. When do you pick Redis over Postgres?
5. What column protects tenant data in a shared table?
6. Which pgvector operator is cosine distance, and why must the index operator class match it?
