# Evals, explained from zero

This page assumes you know nothing about search evaluation. It takes about five minutes.

## What problem are we solving?

pamet stores memories, and an agent searches them:

> **Memory:** "My cat is called Mimi"
> **Question:** "What is the name of my cat?"

If search returns that memory, the agent can answer. If it doesn't, the agent can't.

An **eval** is a test for search quality. We write down questions, and for each one the memories that *should* come back. Then we run search and count how often it was right. That gives us a number, so when we change how search works we can tell whether it got better or worse.

## The three words you need

- **expected**: the memories that should be found. We decide these by hand.
- **returned**: the memories search actually gave back, best first.
- **k**: how many results from the top we look at. "top 5" means k = 5.

## Metric 1: recall@k

*Of the memories we expected, what fraction is in the top k?*

```text
recall@k = expected memories found in the top k / number of expected memories
```

Say we expect 4 memories, `A B C D`, and search returns:

```text
position   1   2   3   4   5   6   7   8   9   10
returned   X   B   Y   Z   A   C   W   V   U   T
```

| | Found so far | Score |
|---|---|---|
| recall@1 | nothing | 0/4 = 0% |
| recall@5 | B, A | 2/4 = 50% |
| recall@10 | B, A, C | 3/4 = 75% |

`D` never came back, so no k in this list reaches 100%.

The bottom number is always the number of **expected** memories. And a memory returned twice still counts once, otherwise you could score above 100%.

## Metric 2: all-found@k

*Are **all** the expected memories in the top k? Yes = 1, no = 0.*

Why have this too? Look at this question:

> "What city does my sister's employer operate from?"
> - A: "My sister Ana works at Acme"
> - B: "Acme is based in Varna"

If search finds only A, recall is 50%. But the agent can't answer **at all**, because the city is in B. all-found gives this 0, which is the honest score. Questions that need several memories combined are called **multi-hop**.

## Which k should I look at?

The one that matches how many results your agent reads.

| | recall@1 | recall@10 |
|---|---|---|
| Method R | 80% | 82% |
| Method S | 30% | 95% |

If your agent reads only the first result, R is far better. If it reads ten, S is better.

## From many questions to one number

Each question gets its own score. There are two ways to combine them, and they can disagree.

| Question | Expected memories | Found | Recall |
|---|---|---|---|
| List every city I've lived in | 8 | 6 | 75% |
| What's my dog's name? | 1 | 0 | 0% |
| Where do I work? | 1 | 0 | 0% |

- **Micro average**: put all memories in one pile. 6 found out of 10 = **60%**.
- **Macro average**: average the recall column. (75 + 0 + 0) / 3 = **25%**.

Micro says 60%, yet two of the three questions failed completely. The city question has 8 memories, so it gets 8 votes. Macro gives every question one vote. To know whether the agent is more useful, look at **macro**.

## Question types

The hand-written questions come in three types:

- **same-words**: the question uses the words from the memory ("What is the name of my cat?").
- **paraphrase**: same meaning, different words ("What is my pet's name?" when the memory says *cat*).
- **multi-hop**: needs more than one memory.

pamet searches with BM25 today, which matches words and knows nothing about meaning. So we expect it to do well on same-words and badly on paraphrase. Embeddings, which search by meaning, are the next method to try.

## Running it

```sh
bun run eval        # run the questions in eval/cases.json
bun test test/eval  # test the two metric functions
```

## Where things live

| File | What it is |
|---|---|
| `eval/cases.json` | the memories, questions and expected answers |
| `eval/metrics.ts` | `recallAtK` and `allFoundAtK` |
| `eval/run.ts` | runs search on every question and prints the scores |
| `test/eval/metrics.test.ts` | tests for the metrics |

## Current results (BM25, k = 5, 2026-12-16)

| | Score |
|---|---|
| same-words (micro) | 6/6 (100%) |
| paraphrase (micro) | 1/7 (14%) |
| multi-hop (micro) | 2/2 (100%) |
| overall (micro) | 9/15 (60%) |
| overall (macro) | 57% |

There are only 14 questions, so a single question moves the macro score by about 7 points. Don't read much into small differences yet.

## What's next

Reporting all the metrics per question type and saving the results is tracked in [#9](https://github.com/boringslav/pamet-core/issues/9).

## Read more

See the [reading list](reading-list.md), section 2.
