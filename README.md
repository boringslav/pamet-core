# pamet

To install dependencies:

```bash
bun install
```

To run:

```bash
bun run index.ts
```

To type check:

```bash
bun check
```

Run `bun fmt` to format the code.

This project was created using `bun init` in bun v1.4.5. [Bun](https://bun.com) is a fast all-in-one JavaScript runtime.

## Docs

- [Evals, explained from zero](docs/evals.md): how we measure whether search is any good
- [Reading list](docs/reading-list.md): papers and articles behind the project

## Learning progress

I'm building pamet to learn how agent memory works, with Claude as a Socratic tutor. Current topic: **retrieval eval metrics** (last session: 2026-12-16).

Levels: 0 unaware, 1 heard of it, 2 can follow along, 3 can do with help, 4 can do independently, 5 can teach it.

```text
Topic: retrieval eval metrics                 overall: ███████░░░ 73%
--------------------------------------------------------------------
1 what eval measures         [██████░░░░]  3/5
2 recall@k                   [████████░░]  4/5  * independent
3 choosing k                 [████████░░]  4/5  * independent
4 all-found@k vs recall@k    [████████░░]  4/5  * independent
5 aggregating                [██████░░░░]  3/5
6 pure functions, test-first [████████░░]  4/5  * independent
7 wiring + saving results    [██░░░░░░░░]  1/5  <- current focus
8 comparing methods          [████░░░░░░]  2/5
--------------------------------------------------------------------
```

Next session picks up at [#9](https://github.com/boringslav/pamet-core/issues/9), starting with this question: if all we saved for BM25 was "macro recall@5: 57%", could we tell later whether embeddings fixed paraphrase?
