import type { Scores, TypeScores } from "./schema";

/**
 * @param expected ids that should be found
 * @param returned ids search gave back, best first
 * @param k how many of the top results count
 */
export function recallAtK(
  expected: string[],
  returned: string[],
  k: number,
): number {
  const topKResults = returned.slice(0, k);
  const topKCount = expected.filter((id) => topKResults.includes(id)).length;
  return topKCount / expected.length;
}

/**
 * @param expected ids that should be found
 * @param returned ids search gave back, best first
 * @param k how many of the top results count
 * @returns 1 if every expected id is in the top k, otherwise 0
 */
export function allFoundAtK(
  expected: string[],
  returned: string[],
  k: number,
): number {
  const topKResults = returned.slice(0, k);
  const everyExpectedFound = expected.every((id) => topKResults.includes(id));
  return everyExpectedFound ? 1 : 0;
}

/**
 * Macro average: every question counts once.
 *
 * @param scores one entry per question of a single type
 * @returns null scores if there are no questions, so it can't be read as 0%
 */
export function averageByType(scores: Scores[]): TypeScores {
  const count = scores.length;
  if (count === 0) return { count, scores: null };
  const mean = (metric: keyof Scores) => scores.reduce((sum, s) => sum + s[metric], 0) / count;
  return {
    count,
    scores: {
      "recall@1": mean("recall@1"),
      "recall@5": mean("recall@5"),
      "recall@10": mean("recall@10"),
      "allFound@10": mean("allFound@10"),
    },
  };
}
