import { expect, test } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openMemoryStore } from "../../src/memory/store";

test("finds a memory with its source after reopening, until forgotten", () => {
  const dir = mkdtempSync(join(tmpdir(), "memory-"));
  const path = join(dir, "test.db");
  const source = { kind: "manual", ref: "test" } as const;

  const first = openMemoryStore({ path });
  const { id } = first.add({ text: "I use Bun", source });
  first.close();

  const second = openMemoryStore({ path });
  expect(second.search("bun")[0]?.memory.source).toEqual(source);
  expect(second.forget(id)).toBe(true);
  expect(second.search("bun")).toEqual([]);
  expect(second.forget(id)).toBe(false);
  second.close();

  rmSync(dir, { recursive: true, force: true });
});
