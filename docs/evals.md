# Evals in short

An **eval** is a test for search quality: questions, the memories each one *should* return, and a count of how often search got them.

## Words

- **expected**: memories that should be found (picked by hand)
- **returned**: memories search gave back, best first
- **k**: how many top results we look at

## Two metrics

**recall@k**: what fraction of the expected memories is in the top k.

```text
expected: A B C D      returned: X B Y Z A C ...

recall@1 = 0/4     recall@5 = 2/4     recall@10 = 3/4
```

**all-found@k**: 1 if *every* expected memory is in the top k, else 0. It matters for questions that need several memories:

> "What city does my sister's employer operate from?"
> needs "My sister Ana works at Acme" **and** "Acme is based in Varna"

Finding one gives 50% recall, but the agent still can't answer.

**Which k?** The number of results your agent actually reads.

## Combining questions

| Question | Found | Recall |
|---|---|---|
| Every city I've lived in | 6 of 8 | 75% |
| My dog's name | 0 of 1 | 0% |
| Where I work | 0 of 1 | 0% |

- **Micro**: all memories in one pile. 6/10 = 60%.
- **Macro**: average of the recall column. 25%.

Macro gives every question one vote, so use it.

## Question types

- **same-words**: question uses the memory's words
- **paraphrase**: same meaning, different words
- **multi-hop**: needs more than one memory

## Saving results

One overall number is not enough to compare methods:

- It can't say which type changed. A gain in paraphrase and a loss in multi-hop can cancel out.
- So report each type separately.
- A type score says *that* something dropped, not *where*. So also save, per question: the question, expected refs and returned refs in order. Missed refs and score follow from those.

Two files are only comparable if they used the same test:

- Adding a question, or rewording one, moves the score while search stays the same. Counting questions misses a reword, so save a **hash** of `cases.json`.
- Search must return at least as many results as the largest k. With a limit of 5, "recall@10" is really recall@5. Raising the limit leaves recall@1 and recall@5 unchanged.

A question type with no questions has no average (`0 / 0` is `NaN`, which JSON writes as `null` without any error). Save the number of questions per type, and `null` scores when it is zero.

## What the eval does not tell you

- **Whether the answer is right.** It tests search only. The model can ignore a memory that search returned.
- **How search holds up at scale.** A few dozen memories give the right one little competition. More distractor memories make the test closer to real use.

## Testing the scoring code

Pick test inputs that a wrong implementation fails. `[0.5, 1, 0]` has both mean and median 0.5; `[1, 1, 0.4]` tells them apart. Compare decimals with `toBeCloseTo`.

## Current results (BM25, k = 5, 2026-12-16)

| | Score |
|---|---|
| same-words (micro) | 6/6 (100%) |
| paraphrase (micro) | 1/7 (14%) |
| multi-hop (micro) | 2/2 (100%) |
| overall (micro) | 9/15 (60%) |
| overall (macro) | 57% |

Only 14 questions, so one question moves macro by about 7 points.

## Running it

```sh
bun run eval        # run the questions in eval/cases.json
bun test test/eval  # test the metric functions
```

| File | What it is |
|---|---|
| `eval/cases.json` | memories, questions, expected answers |
| `eval/metrics.ts` | `recallAtK`, `allFoundAtK` |
| `eval/run.ts` | runs every question, prints scores |

Next: [#9](https://github.com/boringslav/pamet-core/issues/9). Background: [reading list](reading-list.md), section 2.
