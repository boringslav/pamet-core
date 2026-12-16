import { test, expect } from "bun:test";
import { allFoundAtK, recallAtK } from "../../eval/metrics";

test("recall@k", () => {
  const expected = ["A", "B", "C", "D"];
  const returned = ["X", "B", "Y", "Z", "A", "C", "W", "V", "U", "T"];

  // None is in top 1, so recall found out 0 of 4
  expect(recallAtK(expected, returned, 1)).toBe(0 / expected.length);
  expect(recallAtK(expected, returned, 5)).toBe(2 / expected.length);
  expect(recallAtK(expected, returned, 10)).toBe(3 / expected.length);
});

test("a result returned twice counts once", () => {
  const expected = ["A", "B"];
  const returned = ["A", "A", "A"];

  expect(recallAtK(expected, returned, 2)).toBe(1 / expected.length);
});

test("all-found@k", () => {
  const expected = ["A", "B"];
  const returned = ["A", "X", "Y", "Z", "B"];

  expect(allFoundAtK(expected, returned, 2)).toBe(0);
  expect(allFoundAtK(expected, returned, 5)).toBe(1);
});
