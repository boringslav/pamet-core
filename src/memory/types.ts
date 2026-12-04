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
export const NewMemorySchema = z.object({ text: nonBlank, source: SourceSchema });

export type SourceKind = z.infer<typeof SourceKindSchema>;
export type Source = z.infer<typeof SourceSchema>;
export type NewMemory = z.infer<typeof NewMemorySchema>;

export type MemoryId = number;

export interface Memory extends NewMemory {
  id: MemoryId;
  createdAt: string; // ISO 8601, UTC
}

export interface SearchOptions {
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
  search(query: string, options?: SearchOptions): SearchResult[];

  /** Permanently deletes a memory. Returns false if the ID doesn't exist. */
  forget(id: MemoryId): boolean;

  close(): void;
}
