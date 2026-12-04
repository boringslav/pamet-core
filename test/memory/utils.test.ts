import { expect, test } from "bun:test";
import { toFtsQuery } from "../../src/memory/utils";

test("quotes each word and joins with OR", () => {
  expect(toFtsQuery("green tea")).toBe('"green" OR "tea"');
});

test("drops punctuation and FTS5 syntax", () => {
  expect(toFtsQuery('tea* "NOT" (coffee)')).toBe('"tea" OR "NOT" OR "coffee"');
});

test("keeps non-ASCII letters and digits", () => {
  expect(toFtsQuery("София 42")).toBe('"София" OR "42"');
});

test("returns null when there are no words", () => {
  expect(toFtsQuery("")).toBeNull();
  expect(toFtsQuery("  ?! ")).toBeNull();
});
