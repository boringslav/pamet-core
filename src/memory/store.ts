import { Database } from "bun:sqlite";
import {
  NewMemorySchema,
  ScopeSchema,
  type MemoryId,
  type MemoryStore,
  type Scope,
  type SourceKind,
  type StoreConfig,
} from "./types";
import { DELETE_MEMORY, INSERT_MEMORY, SCHEMA, SEARCH_MEMORIES } from "./sql";
import { toFtsQuery } from "./utils";

export function openMemoryStore({ path, now = () => new Date() }: StoreConfig): MemoryStore {
  const db = new Database(path, { create: true, strict: true });
  db.run(SCHEMA);

  const insert = db.query<
    never,
    {
      text: string;
      kind: SourceKind;
      ref: string;
      userId: string | null;
      agentId: string | null;
      projectId: string | null;
      createdAt: string;
    }
  >(INSERT_MEMORY);
  const select = db.query<
    {
      id: MemoryId;
      text: string;
      kind: SourceKind;
      ref: string;
      userId: string | null;
      agentId: string | null;
      projectId: string | null;
      createdAt: string;
      score: number;
    },
    { match: string; limit: number; userId: string | null; agentId: string | null; projectId: string | null }
  >(SEARCH_MEMORIES);
  const remove = db.query<never, { id: MemoryId }>(DELETE_MEMORY);

  return {
    /** Throws a ZodError if the input is invalid. */
    add(input) {
      const parsed = NewMemorySchema.parse(input);
      const { text, source, scope } = parsed;
      // Normalised so every stored date has the same format.
      const createdAt = new Date(parsed.createdAt ?? now()).toISOString();
      const { lastInsertRowid } = insert.run({
        text,
        ...source,
        userId: scope.userId ?? null,
        agentId: scope.agentId ?? null,
        projectId: scope.projectId ?? null,
        createdAt,
      });
      return { id: Number(lastInsertRowid), text, source, scope, createdAt };
    },
    /** Throws a ZodError if the scope is invalid. */
    search(query, { scope, limit = 10 }) {
      const { userId, agentId, projectId } = ScopeSchema.parse(scope);
      if (!Number.isInteger(limit) || limit < 1) {
        throw new RangeError(`limit must be a positive integer, got ${limit}`);
      }
      const match = toFtsQuery(query);
      if (!match) return [];
      const params = { match, limit, userId: userId ?? null, agentId: agentId ?? null, projectId: projectId ?? null };
      return select.all(params).map(({ kind, ref, userId, agentId, projectId, score, ...rest }) => ({
        memory: { ...rest, source: { kind, ref }, scope: toScope({ userId, agentId, projectId }) },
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

/** Drops unset (NULL) scope columns, so a scope only has the fields it was saved with. */
function toScope(columns: { [K in keyof Scope]-?: string | null }): Scope {
  return Object.fromEntries(Object.entries(columns).filter(([, value]) => value !== null));
}
