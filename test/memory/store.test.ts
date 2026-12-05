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
  const { id } = first.add({ text: "I use Bun", source, scope: { userId: "boris" } });
  first.close();

  const second = openMemoryStore({ path });
  expect(second.search("bun", { scope: { userId: "boris" } })[0]?.memory.source).toEqual(source);
  expect(second.forget(id)).toBe(true);
  expect(second.search("bun", { scope: { userId: "boris" } })).toEqual([]);
  expect(second.forget(id)).toBe(false);
  second.close();

  rmSync(dir, { recursive: true, force: true });
});

const source = { kind: "conversation", ref: "chat#1" } as const;

test("add keeps the scope it is given", () => {
  const store = openMemoryStore({ path: ":memory:" });
  const scope = { userId: "boris", projectId: "pamet" };

  const memory = store.add({ text: "I use Bun", source, scope });

  expect(memory.scope).toEqual(scope);
  store.close();
});

test("add rejects a memory with no scope fields", () => {
  const store = openMemoryStore({ path: ":memory:" });

  expect(() => store.add({ text: "I use Bun", source, scope: {} })).toThrow(
    "Scope needs at least one of userId, agentId or projectId",
  );
  store.close();
});

test("search returns only memories of the same user", () => {
  const store = openMemoryStore({ path: ":memory:" });
  store.add({ text: "My cat is Whiskers", source, scope: { userId: "boris" } });
  store.add({ text: "My cat is Tom", source, scope: { userId: "ana" } });

  const texts = store.search("cat", { scope: { userId: "boris" } }).map((r) => r.memory.text);

  expect(texts).toEqual(["My cat is Whiskers"]);
  store.close();
});

test("search needs every scope field it gives to match", () => {
  const store = openMemoryStore({ path: ":memory:" });
  store.add({ text: "I prefer tabs", source, scope: { userId: "boris" } });
  store.add({ text: "pamet uses tabs", source, scope: { userId: "boris", projectId: "pamet" } });

  const texts = store
    .search("tabs", { scope: { userId: "boris", projectId: "pamet" } })
    .map((r) => r.memory.text);

  expect(texts).toEqual(["pamet uses tabs"]);
  store.close();
});

test("search rejects a scope with no fields", () => {
  const store = openMemoryStore({ path: ":memory:" });
  store.add({ text: "I use Bun", source, scope: { userId: "boris" } });

  expect(() => store.search("bun", { scope: {} })).toThrow(
    "Scope needs at least one of userId, agentId or projectId",
  );
  store.close();
});

test("add uses the given createdAt, or the store's clock when none is given", () => {
  const store = openMemoryStore({ path: ":memory:", now: () => new Date("2026-12-05T10:00:00Z") });
  const scope = { userId: "boris" };

  const imported = store.add({ text: "I moved to Sofia", source, scope, createdAt: "2023-05-20T08:30:00.000Z" });
  const fresh = store.add({ text: "I moved to Plovdiv", source, scope });

  expect(imported.createdAt).toBe("2023-05-20T08:30:00.000Z");
  expect(fresh.createdAt).toBe("2026-12-05T10:00:00.000Z");
  expect(store.search("Sofia", { scope })[0]?.memory.createdAt).toBe("2023-05-20T08:30:00.000Z");
  store.close();
});
