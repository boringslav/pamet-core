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
- Keep every run. Overwriting the last one means there is nothing to compare a change against.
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

## Current results (BM25, 2026-12-18)

| Type (questions) | recall@1 | recall@5 | recall@10 | all-found@10 |
|---|---|---|---|---|
| same-words (6) | 83% | 100% | 100% | 100% |
| paraphrase (7) | 0% | 14% | 29% | 29% |
| multi-hop (1) | 50% | 100% | 100% | 100% |

Scores are macro averages. With so few questions, one paraphrase question is 14 points, and multi-hop has only one.

The database is rebuilt on every run, and every case is loaded before any question runs. So every question searches all 38 memories.

The run before this reported paraphrase recall@5 as 29%. It asked each case's questions right after loading that case, so earlier questions searched fewer memories. For example, "Which operating system is on the computer I use?" found its memory at rank 5 with 13 memories loaded, but at rank 8 with all 38.

## Running it

```sh
bun run eval        # run eval/cases.json and save a new results file
bun eval/diff.ts    # compare the two most recent runs (or pass two results files)
bun test test/eval  # test the scoring functions
```

| File | What it is |
|---|---|
| `eval/cases.json` | memories, questions, expected answers |
| `eval/metrics.ts` | `recallAtK`, `allFoundAtK`, `averageByType` |
| `eval/run.ts` | runs every question, prints and saves scores |
| `eval/diff.ts` | compares two runs, per type and per question |
| `eval/results/` | one file per run, named `<suite>-<method>-<time>.json`, never overwritten |

Background: [reading list](reading-list.md), section 2.
