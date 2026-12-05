import { SourceKindSchema } from "./types";

// Built from SourceKindSchema so the DB constraint matches validation.
const sourceKinds = SourceKindSchema.options.map((k) => `'${k}'`).join(", ");

export const SCHEMA = `
CREATE TABLE IF NOT EXISTS memories (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  text        TEXT NOT NULL CHECK (length(trim(text)) > 0),
  source_kind TEXT NOT NULL CHECK (source_kind IN (${sourceKinds})),
  source_ref  TEXT NOT NULL CHECK (length(trim(source_ref)) > 0),
  user_id     TEXT,
  agent_id    TEXT,
  project_id  TEXT,
  created_at  TEXT NOT NULL
) STRICT;

CREATE VIRTUAL TABLE IF NOT EXISTS memories_fts USING fts5(
  text,
  content='memories',
  content_rowid='id'
);

CREATE TRIGGER IF NOT EXISTS memories_after_insert AFTER INSERT ON memories BEGIN
  INSERT INTO memories_fts (rowid, text) VALUES (new.id, new.text);
END;

CREATE TRIGGER IF NOT EXISTS memories_after_delete AFTER DELETE ON memories BEGIN
  INSERT INTO memories_fts (memories_fts, rowid, text)
  VALUES ('delete', old.id, old.text);
END;
`;

export const INSERT_MEMORY = `
INSERT INTO memories (text, source_kind, source_ref, user_id, agent_id, project_id, created_at)
VALUES ($text, $kind, $ref, $userId, $agentId, $projectId, $createdAt)
`;

// bm25() is lower-is-better, so negate it for the higher-is-better score.
// Columns are aliased to match Memory's field names.
// A NULL scope parameter means the search didn't give that field, so it doesn't filter.
export const SEARCH_MEMORIES = `
SELECT m.id, m.text, m.source_kind AS kind, m.source_ref AS ref, m.created_at AS createdAt,
       m.user_id AS userId, m.agent_id AS agentId, m.project_id AS projectId,
       -bm25(memories_fts) AS score
FROM memories_fts JOIN memories m ON m.id = memories_fts.rowid
WHERE memories_fts MATCH $match
  AND ($userId IS NULL OR m.user_id = $userId)
  AND ($agentId IS NULL OR m.agent_id = $agentId)
  AND ($projectId IS NULL OR m.project_id = $projectId)
ORDER BY score DESC, m.id DESC
LIMIT $limit
`;

// The memories_after_delete trigger removes the row from the FTS index too.
export const DELETE_MEMORY = `DELETE FROM memories WHERE id = $id`;
