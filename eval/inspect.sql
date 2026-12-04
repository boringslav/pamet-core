-- Queries for inspecting eval.db (run `bun run eval` first to create it).
-- In DataGrip: put the cursor in a query and press Cmd+Enter to run just that one.
--
-- Tables:
--   memories      one row per stored message (source_ref is "case-id#message-id")
--   memories_fts  full-text index over memories.text (kept in sync by triggers)


-- 1. Everything that's stored, newest first
SELECT id, source_ref, text, created_at
FROM memories
ORDER BY id DESC;


-- 2. How many messages each case has
SELECT substr(source_ref, 1, instr(source_ref, '#') - 1) AS case_id,
       count(*)                                          AS messages
FROM memories
GROUP BY case_id
ORDER BY case_id;


-- 3. All messages for one case (change the case ID)
SELECT id, source_ref, text
FROM memories
WHERE source_ref LIKE 'case-002#%'
ORDER BY id;


-- 4. Search exactly like the store does, best match first.
--    Write the question the way toFtsQuery would: each word in quotes, joined by OR.
--    "What am I using for this project?"  ->  '"What" OR "am" OR "I" OR "using" OR "for" OR "this" OR "project"'
SELECT m.source_ref,
       m.text,
       -bm25(memories_fts) AS score
FROM memories_fts
JOIN memories m ON m.id = memories_fts.rowid
WHERE memories_fts MATCH '"What" OR "is" OR "my" OR "favourite" OR "editor"'
ORDER BY score DESC, m.id DESC
LIMIT 5;


-- 5. Same search, with the matching words marked [like this],
--    to see which words in each message made it match
SELECT m.source_ref,
       highlight(memories_fts, 0, '[', ']') AS matched,
       -bm25(memories_fts)                  AS score
FROM memories_fts
JOIN memories m ON m.id = memories_fts.rowid
WHERE memories_fts MATCH '"What" OR "am" OR "I" OR "using" OR "for" OR "this" OR "project"'
ORDER BY score DESC;


-- 6. Does a single word match anything? Useful for working out a MISS:
--    if the word in the question never appears in the message, FTS can't find it.
--    e.g. "Which database holds my data?" misses m3 ("I store everything in SQLite.")
--    because none of its words are in that message.
SELECT m.source_ref, m.text
FROM memories_fts
JOIN memories m ON m.id = memories_fts.rowid
WHERE memories_fts MATCH '"database"';


-- 7. Messages stored more than once with the same text (under different refs)
SELECT text, count(*) AS copies, group_concat(source_ref, ', ') AS refs
FROM memories
GROUP BY text
HAVING count(*) > 1
ORDER BY copies DESC;


-- 8. Every word in the index, with how many messages contain it.
--    The first statement creates a temporary helper table. It only lasts for
--    the current connection and doesn't change eval.db.
CREATE VIRTUAL TABLE IF NOT EXISTS temp.memories_vocab USING fts5vocab(main, memories_fts, row);

SELECT term, doc AS messages, cnt AS occurrences
FROM temp.memories_vocab
ORDER BY messages DESC, term;


-- 9. Check that the full-text index matches the memories table.
--    Runs silently if all is well; errors with "database disk image is malformed" if not.
INSERT INTO memories_fts (memories_fts) VALUES ('integrity-check');
