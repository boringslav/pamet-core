# Reading list

Papers and articles behind what pamet is building, ordered by the stage of work where they help most.

## 1. Retrieval basics (BM25, what pamet uses today)

- **SQLite FTS5 Extension**: the full-text index pamet's BM25 runs on. Read the section "The bm25() function".
  https://www.sqlite.org/fts5.html
- **Introduction to Information Retrieval** (Manning, Raghavan, Schütze, 2008): free textbook. Chapter 6 covers term weighting and tf-idf, the idea BM25 builds on. Chapter 8 covers evaluation (recall, precision, ranked metrics).
  https://nlp.stanford.edu/IR-book/ (the host refused a connection when checked on 2026-12-05; try again later)
- **The Probabilistic Relevance Framework: BM25 and Beyond** (Robertson & Zaragoza, 2009): the definitive BM25 reference, by its inventors. Paywalled.
  https://doi.org/10.1561/1500000019

## 2. Evaluating memory (the eval work now)

- **LongMemEval: Benchmarking Chat Assistants on Long-Term Interactive Memory** (Wu et al., 2024): the benchmark pamet imports. Read it for the question types, how the histories were built, and its retrieval experiments (including the BM25 baseline).
  https://arxiv.org/abs/2410.10813
- **Evaluating Very Long-Term Conversational Memory of LLM Agents** (Maharana et al., 2024): the LoCoMo benchmark, which mem0 reports its results on.
  https://arxiv.org/abs/2402.17753
- **BEIR: A Heterogenous Benchmark for Zero-shot Evaluation of Information Retrieval Models** (Thakur et al., 2021): shows that BM25 is a hard baseline to beat outside the data a model was trained on. Good grounding before expecting embeddings to win everywhere.
  https://arxiv.org/abs/2104.08663

## 3. Embeddings and hybrid search (the next retrieval method)

- **Sentence-BERT: Sentence Embeddings using Siamese BERT-Networks** (Reimers & Gurevych, 2019): how sentence embeddings for search work.
  https://arxiv.org/abs/1908.10084
- **Dense Passage Retrieval for Open-Domain Question Answering** (Karpukhin et al., 2020): dense retrieval compared head to head with BM25.
  https://arxiv.org/abs/2004.04906
- **Reciprocal Rank Fusion outperforms Condorcet and individual Rank Learning Methods** (Cormack, Clarke & Büttcher, SIGIR 2009): the simple, standard way to combine BM25 and embedding rankings. Author's PDF:
  http://cormack.uwaterloo.ca/cormacksigir09-rrf.pdf

## 4. Memory systems for agents (the layer as a whole)

- **Mem0: Building Production-Ready AI Agents with Scalable Long-Term Memory** (Chhikara et al., 2025): the design pamet is modelled on. Fact extraction, updates, and graph memory.
  https://arxiv.org/abs/2504.19413
- **Generative Agents: Interactive Simulacra of Human Behavior** (Park et al., 2023): the "memory stream", which ranks memories by recency, importance and relevance. Relevant to `createdAt` and temporal questions.
  https://arxiv.org/abs/2304.03442
- **MemGPT: Towards LLMs as Operating Systems** (Packer et al., 2023): memory tiers that the agent manages itself, like an operating system's paging.
  https://arxiv.org/abs/2310.08560
- **Zep: A Temporal Knowledge Graph Architecture for Agent Memory** (Rasmussen et al., 2025): memory as a knowledge graph that tracks time. Reports results on LongMemEval.
  https://arxiv.org/abs/2501.13956
- **A-MEM: Agentic Memory for LLM Agents** (Xu et al., 2025): memories that link to each other and evolve, like a Zettelkasten.
  https://arxiv.org/abs/2502.12110

## 5. Raw logs vs extracted memories (the big design debate)

- **The bitter lesson for agent memory** (Arjun Kumar, Hatchery, 2 Dec 2026): argues that an agent searching its own raw event log (SQLite FTS5 + SQL) matches or beats extraction-based systems like mem0 on LongMemEval, BEAM and DolphinBench, and gains more as models get stronger. Proposes caches and indexes as derived views over an immutable log. Partly promotional, and some competitor numbers are self-reported.
  https://hatchery.build/blog/the-bitter-lesson-for-agent-memory
- **The Bitter Lesson** (Rich Sutton, 2019): the essay the post above builds on. General methods that scale with compute beat hand-built knowledge.
  http://www.incompleteideas.net/IncIdeas/BitterLesson.html
- **Sleep-time Compute** (Letta, 2025): doing work ahead of time, offline, helps when queries are predictable. Computing at query time wins when they aren't.
  https://arxiv.org/abs/2504.13171
- **BEAM** benchmark: long-term memory tested at 100K to 10M tokens.
  https://arxiv.org/abs/2510.27246
- **DolphinBench** (mem0): 600 tasks covering recall and preference transfer.
  https://github.com/mem0ai/dolphinbench

These last links come from the Hatchery post and haven't been checked individually.
