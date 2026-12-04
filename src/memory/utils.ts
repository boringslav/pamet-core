// A "word" is a run of letters or digits, in any language.
// Everything else (spaces, punctuation, FTS5 operators like * " ( ) ) is skipped.
const WORD = /[\p{L}\p{N}]+/gu;

/**
 * Turns plain text into a safe FTS5 query.
 *
 *   "green tea!"  ->  "green" OR "tea"
 *
 * Each word is wrapped in quotes so FTS5 treats it as plain text, never as
 * syntax. Words are joined with OR so a memory matching only some of them is
 * still found (bm25 ranks memories that match more words higher).
 * Returns null when the text has no words.
 */
export function toFtsQuery(text: string): string | null {
  const words = text.match(WORD) ?? [];
  if (words.length === 0) return null;

  const quotedWords = words.map((word) => `"${word}"`);
  return quotedWords.join(" OR ");
}
