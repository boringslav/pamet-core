import { z } from "zod";

const nonBlank = z.string().refine((s) => s.trim().length > 0, "Must not be blank");

/**
 * A schema for validating source kinds.
 * conversation: A conversation memory, e.g. a chat message.
 * manual: A manually added memory, e.g. a note.
 * file: A memory extracted from a file, e.g. a document or code snippet. 
 */
export const SourceKindSchema = z.enum(["conversation", "manual", "file"]);
export const SourceSchema = z.object({ kind: SourceKindSchema, ref: nonBlank });
/**
 * Who a memory belongs to. Search returns only memories whose scope has
 * every field the search gives (exact match).
 */
export const ScopeSchema = z.object({
  userId: nonBlank.optional(),
  agentId: nonBlank.optional(),
  projectId: nonBlank.optional(),
}).refine(
  (scope) => Object.values(scope).some((value) => value !== undefined),
  "Scope needs at least one of userId, agentId or projectId",
);
export const NewMemorySchema = z.object({
  text: nonBlank,
  source: SourceSchema,
  scope: ScopeSchema,
  // ISO 8601, UTC. Set it when importing older messages; defaults to the store's clock.
  createdAt: z.iso.datetime().optional(),
});

export type SourceKind = z.infer<typeof SourceKindSchema>;
export type Source = z.infer<typeof SourceSchema>;
export type Scope = z.infer<typeof ScopeSchema>;
export type NewMemory = z.infer<typeof NewMemorySchema>;

export type MemoryId = number;

export interface Memory extends NewMemory {
  id: MemoryId;
  createdAt: string; // ISO 8601, UTC
}

export interface SearchOptions {
  scope: Scope; // only memories with every field given here are searched
  limit?: number; // default 10
}

export interface SearchResult {
  memory: Memory;
  score: number; // higher is better
}

export interface StoreConfig {
  path: string; // database file, or ":memory:"
  now?: () => Date; // injectable clock for tests
}

export interface MemoryStore {
  add(input: NewMemory): Memory;

  /** Takes plain text, not FTS5 syntax. Best match first; [] if nothing matches. */
  search(query: string, options: SearchOptions): SearchResult[];

  /** Permanently deletes a memory. Returns false if the ID doesn't exist. */
  forget(id: MemoryId): boolean;

  close(): void;
}
