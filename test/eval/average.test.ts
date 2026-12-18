import { test, expect } from "bun:test";
import { averageByType } from "../../eval/metrics";
import type { Scores } from "../../eval/schema";

const scores = (value: number): Scores => ({
  "recall@1": value,
  "recall@5": value,
  "recall@10": value,
  "allFound@10": value,
});

test("no questions gives null scores, not NaN", () => {
  expect(averageByType([])).toEqual({ count: 0, scores: null });
});

test("one question is its own average", () => {
  expect(averageByType([scores(0.5)])).toEqual({ count: 1, scores: scores(0.5) });
});

test("averages every metric, taking the mean and not the median", () => {
  const result = averageByType([scores(1), scores(1), { ...scores(0.4), "recall@1": 0.1 }]);

  expect(result.count).toBe(3);
  expect(result.scores?.["recall@1"]).toBeCloseTo(0.7);
  expect(result.scores?.["recall@5"]).toBeCloseTo(0.8);
  expect(result.scores?.["recall@10"]).toBeCloseTo(0.8);
  expect(result.scores?.["allFound@10"]).toBeCloseTo(0.8);
});
