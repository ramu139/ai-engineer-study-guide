# Phase 1 — Programming Foundation (Python)

**Goal:** write clean, production-quality Python. This is not optional.

**Definition in one line:** Python is the main language of AI engineering. You use it to call model APIs, clean data, run async pipelines, and serve applications.

```mermaid
flowchart LR
    A[Input: text, CSV, PDF] --> B[Python: clean and validate]
    B --> C[Chunks or prompts]
    C --> D[Async API calls to model or embedding service]
    D --> E[Retry, log tokens and cost]
    E --> F[Save results to DB or file]
    F --> G[FastAPI service or notebook report]
```

## 1.1 Python fundamentals

**Definition.** A variable is a name that points to a value. Python has simple types (numbers, text, truth values), collections (lists, tuples, dicts, sets), and control flow for decisions and loops.

**Data types:** int, float, str, bool, None. Use `type(x)` and `isinstance(x, int)` to check.

**Mutable vs immutable:**
- Mutable: list, dict, set. You can change them in place.
- Immutable: int, str, tuple. Changes create a new object.
- This matters in AI pipelines: a default list argument is shared across calls. Use `None` as default.

```python
def add_item(item, bucket=None):
    bucket = bucket if bucket is not None else []
    bucket.append(item)
    return bucket
```

**Strings:** slicing `s[start:stop:step]`, methods `split`, `join`, `strip`, `replace`, `find`, `startswith`, `endswith`, f-strings.

**Collections:**
- list: ordered, changeable.
- tuple: ordered, fixed. Use for coordinates or config keys.
- dict: key → value. Fast lookup. Use `.get(key, default)` to avoid errors.
- set: unique items, fast membership, union/intersection.
- Nested collections: list of dicts is the shape of most JSON and API data.

**Control flow:** `if/elif/else`, `for` over list/dict/range, `while` with `break/continue`, `enumerate`, `zip`.

**Watch out.** `dict.get("x")` returns `None` when the key is missing. Decide whether `None` means "missing" or "the value is None".

## 1.2 Functions

**Definition.** A function is a named block of code that takes inputs and returns an output. It keeps logic reusable and testable.

- `def f(a, b=1, *args, **kwargs)` – AI SDKs use `**kwargs` everywhere.
- Return tuples and unpack: `x, y = fn()`.
- Lambdas for short keys: `sorted(items, key=lambda x: x["score"])`.
- **Recursion:** a function that calls itself. Every recursive function needs a base case.
- Docstrings describe purpose, arguments, and return value.

```python
def chunk_text(text: str, size: int = 500, overlap: int = 50) -> list[str]:
    """Split text into overlapping chunks. Returns an empty list for empty text."""
    if size <= overlap:
        raise ValueError("size must be greater than overlap")
    return [text[i:i + size] for i in range(0, len(text), size - overlap)]
```

## 1.3 Object-oriented programming (OOP)

**Definition.** OOP groups data and behaviour into classes. A class is a template; an instance is one object made from it.

You need OOP to read LangChain, LlamaIndex, and PyTorch code.

- `class` + `__init__(self, ...)` creates an instance.
- `self` is the instance. Instance variables differ per object; class variables are shared.
- Inheritance: `class Child(Parent)` and `super().__init__()`.
- Dunder methods: `__repr__` (debug view), `__str__` (print view), `__len__`, `__getitem__`.
- `@property` makes a method act like an attribute.
- `@staticmethod` takes no `self`; `@classmethod` takes `cls`.
- `ABC` + `@abstractmethod` defines an interface. Example: every LLM provider class must implement `generate()`.

```python
from abc import ABC, abstractmethod

class Provider(ABC):
    @abstractmethod
    def generate(self, prompt: str) -> str: ...
```

**Watch out.** Deep inheritance trees are hard to debug. Prefer small classes and composition: a `Router` that holds provider objects.

## 1.4 Pythonic code

**Definition.** Pythonic code uses the language's built-in idioms to make intent clear and code short.

- Comprehensions: `[x * 2 for x in nums if x > 0]`.
- Generator expressions: `(x * 2 for x in nums)` – lazy, low memory.
- `map`, `filter`, `reduce` – prefer comprehensions for readability. `reduce` lives in `functools`.
- Unpacking: `first, *rest = items`.
- `any()`, `all()`, `sorted(key=...)`.
- `collections.Counter`, `defaultdict`, `deque` (fast queue).

**Watch out.** A very long one-line comprehension is not Pythonic. It is just compressed. Write a loop when it reads better.

## 1.5 File I/O and data

**Definition.** File I/O reads and writes data to disk. Most AI work uses text, CSV, JSON, PDF, or Parquet.

- `with open("file.txt", encoding="utf-8") as f:` closes the file for you.
- CSV: `csv.reader` / `csv.DictReader`.
- JSON: `json.load()` reads, `json.dump()` writes. LLM outputs are usually JSON.
- Parquet: columnar format for large tables (Pandas, Polars).
- Pickle: saves Python objects. Never load pickle files from untrusted sources.
- `os` for paths and folders; `pathlib.Path` is the modern way; `glob` finds files by pattern.

```python
import json
from pathlib import Path

for p in Path("data").glob("*.json"):
    record = json.loads(p.read_text(encoding="utf-8"))
    print(p.name, record.get("title"))
```

**Watch out.** Always pass `encoding="utf-8"`. The default encoding depends on the operating system and breaks on symbols such as `é`, `₹`, or emoji.

## 1.6 Errors and debugging

**Definition.** An exception is Python's way of saying something went wrong. Error handling catches expected failures and gives a clear response.

- `try / except / finally`. Catch specific exceptions, not bare `except:`.
- `raise ValueError("bad input")`. Make custom exceptions for your domain.
- `logging` with levels DEBUG, INFO, WARNING, ERROR. Use logging, not `print`, in services.
- `breakpoint()` or `pdb` stops the program so you can inspect variables.
- Read tracebacks from the bottom up. The last line is the error.

**Watch out.** `except Exception: pass` hides bugs. If you catch an error, log it or return a useful message.

## 1.7 Performance and memory

**Definition.** Performance is how fast code runs. Memory is how much data it holds at once. Faster code often uses less memory.

- Generators with `yield` produce items one at a time. Streaming LLM output uses this idea.
- `itertools` (`chain`, `islice`, `groupby`) for efficient loops.
- `timeit` measures a small piece; `cProfile` shows where time goes.
- Shallow copy copies the container; deep copy copies nested objects too.
- Use NumPy vector operations instead of Python loops for numeric work.
- Process large files line by line instead of loading the whole file.

## 1.8 NumPy

**Definition.** NumPy is the Python library for fast arrays and matrix math. It is the base of almost every ML library.

- Arrays: `np.array([1, 2, 3])`, `np.zeros((3, 3))`, `np.eye(3)`.
- Shape, ndim, and dtype tell you about the array. Shape errors are the most common bug.
- `reshape`, `flatten`, `ravel` change shape. `stack`, `hstack`, `vstack` combine arrays.
- Boolean indexing: `a[a > 5]`. `np.where(cond, x, y)` selects values.
- **Broadcasting** lets arrays of different shapes combine under rules: align from the right; a size of 1 stretches.
- `a @ b` or `np.dot(a, b)` = matrix product. `np.linalg.inv`, `np.linalg.eig`.
- `sum`, `mean`, `max` with `axis=0` (down rows) or `axis=1` (across columns).
- `np.random.default_rng(seed)` gives a reproducible random generator.

```python
import numpy as np
a = np.array([[1, 2], [3, 4]])
b = np.array([10, 20])
print(a + b)   # broadcasting: b is added to each row
```

**Watch out.** `a / 0` in NumPy gives `inf` or `nan` with a warning; it does not always raise an error. Check for `nan` before training.

## 1.9 Pandas

**Definition.** Pandas handles table data in Python. A `DataFrame` is a table; a `Series` is one column.

- Inspect: `head()`, `info()`, `describe()`, `shape`.
- `loc` uses labels; `iloc` uses positions.
- Filter: `df[df["age"] > 30]`.
- Missing data: `isna()`, `dropna()`, `fillna()`.
- Group: `groupby("city")["sales"].sum()`, `agg`, `pivot_table`, `value_counts`.
- Join: `merge()` (like SQL JOIN), `concat()`, `melt()` (wide → long), `pivot()` (long → wide).
- Dates: `pd.to_datetime(df["date"])`.
- Prefer vector operations to `df.iterrows()` for large tables.

## 1.10 Code quality and project structure

**Definition.** Code quality means code that is easy to read, test, and change. Project structure means putting files in clear places.

- Virtual environment: `python -m venv .venv`, then activate it. Saves dependencies per project.
- `requirements.txt` or `pyproject.toml` records versions.
- Split code into modules and packages (`__init__.py`).
- Type hints: `def chunk(text: str, size: int = 500) -> list[str]:`.
- `dataclasses` make simple data classes without boilerplate.
- `pytest` runs tests. `ruff` or `flake8` finds style bugs. `black` formats.

Suggested layout:

```
app/
  main.py          # FastAPI app
  config.py        # settings from env
  providers/       # LLM adapters
  rag/             # chunk, embed, retrieve
  prompts/         # versioned prompt files
tests/
  test_chunking.py
```

**Watch out.** A notebook is good for exploration. Move reusable code into modules before you deploy or test it.

## 1.11 Python for AI workflows

**Definition.** AI workflows need tools for experiments, configuration, progress, secrets, and reproducibility.

- Jupyter notebooks for exploration; Colab gives a free GPU.
- `tqdm` shows progress bars in long loops.
- `argparse` reads CLI arguments. `yaml` or `hydra` loads configs.
- `python-dotenv` loads API keys from `.env`. Never commit `.env`.
- Seed `random`, `numpy`, and `torch` for reproducible runs.
- Save models with `pickle`, `joblib`, or `torch.save()`.

```python
import random, numpy as np, torch
seed = 42
random.seed(seed); np.random.seed(seed); torch.manual_seed(seed)
```

**Watch out.** Seeds help reproducibility on one machine. GPU operations can still differ across hardware and library versions. Record versions too.

## 1.12 Async Python (important)

**Definition.** Async programming lets one program wait on many slow operations at the same time. It is useful because LLM calls take seconds.

```mermaid
sequenceDiagram
    participant M as main()
    participant T1 as Task 1
    participant T2 as Task 2
    participant T3 as Task 3
    participant A as API
    M->>T1: start call(u1)
    M->>T2: start call(u2)
    M->>T3: start call(u3)
    T1->>A: POST
    T2->>A: POST
    T3->>A: POST
    A-->>T1: response
    A-->>T2: response
    A-->>T3: response
    M-->>M: gather() returns all results
```

```python
import asyncio, httpx

async def call(url):
    async with httpx.AsyncClient(timeout=30) as c:
        r = await c.post(url, json={"prompt": "hi"})
        return r.json()

async def main():
    results = await asyncio.gather(call(u1), call(u2), call(u3))
```

- `async def` defines a coroutine. `await` pauses it until a result is ready.
- `asyncio.run(main())` starts the event loop.
- `asyncio.gather()` runs coroutines concurrently.
- `httpx` supports sync and async; `aiohttp` is async-only.
- Streaming LLM responses need async so one slow stream does not block others.

**Watch out.** Async does not make CPU-heavy code faster. Use a worker process for heavy CPU work. Also set limits: `asyncio.gather` on 1,000 calls at once can hit provider rate limits. Use a semaphore.

## Projects

- 🟢 **Python AI Toolkit CLI** – CLI that calls OpenAI: summarize, translate, sentiment.
- 🟡 **Async Multi-API Caller** – call OpenAI + Anthropic + Gemini at once with retries and backoff.
- 🔴 **Production Data Pipeline** – CSV → clean → batch → embed; progress bar, resume, async batching.

## Check yourself

1. Why is a mutable default argument dangerous?
2. What does `axis=0` mean in a NumPy sum?
3. How does `asyncio.gather` make three LLM calls faster than three awaits in a row?
4. When do you use `loc` vs `iloc`?
5. Why must API keys stay out of git and frontend code?
6. Why is `asyncio.gather` on 1,000 calls without a limit a bad idea?
