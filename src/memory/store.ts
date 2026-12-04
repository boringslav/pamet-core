import { Database } from "bun:sqlite";
import { NewMemorySchema, type MemoryId, type MemoryStore, type SourceKind, type StoreConfig } from "./types";
import { DELETE_MEMORY, INSERT_MEMORY, SCHEMA, SEARCH_MEMORIES } from "./sql";
import { toFtsQuery } from "./utils";

export function openMemoryStore({ path, now = () => new Date() }: StoreConfig): MemoryStore {
  const db = new Database(path, { create: true, strict: true });
  db.run(SCHEMA);

  const insert = db.query<never, { text: string; kind: SourceKind; ref: string; createdAt: string }>(INSERT_MEMORY);
  const select = db.query<
    { id: MemoryId; text: string; kind: SourceKind; ref: string; createdAt: string; score: number },
    { match: string; limit: number }
  >(SEARCH_MEMORIES);
  const remove = db.query<never, { id: MemoryId }>(DELETE_MEMORY);

  return {
    /** Throws a ZodError if the input is invalid. */
    add(input) {
      const { text, source } = NewMemorySchema.parse(input);
      const createdAt = now().toISOString();
      const { lastInsertRowid } = insert.run({ text, ...source, createdAt });
      return { id: Number(lastInsertRowid), text, source, createdAt };
    },
    search(query, { limit = 10 } = {}) {
      if (!Number.isInteger(limit) || limit < 1) {
        throw new RangeError(`limit must be a positive integer, got ${limit}`);
      }
      const match = toFtsQuery(query);
      if (!match) return [];
      return select.all({ match, limit }).map(({ kind, ref, score, ...rest }) => ({
        memory: { ...rest, source: { kind, ref } },
        score,
      }));
    },
    forget(id) {
      return remove.run({ id }).changes > 0;
    },
    close() {
      db.close();
    },
  };
}
