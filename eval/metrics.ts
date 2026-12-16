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
