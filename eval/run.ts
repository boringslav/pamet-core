import { Database } from "bun:sqlite";
import { openMemoryStore } from "../src/memory/store";
import rawCases from "./cases.json";
import { recallAtK } from "./metrics";
import { CasesSchema } from "./schema";

const LIMIT = 5;
// Every hand-written case shares one user, so the cases act as each other's distractors.
const SCOPE = { userId: "handwritten" };
const cases = CasesSchema.parse(rawCases);
const scores: Record<string, { found: number; total: number }> = {};
// One recall@5 score per question.
const recalls: number[] = [];

// One database for every case and run, in the project root for DataGrip.
const DB_PATH = new URL("../eval.db", import.meta.url).pathname;
const store = openMemoryStore({ path: DB_PATH });

// Messages saved by earlier runs, so they aren't added again.
const db = new Database(DB_PATH, { readonly: true });
const savedRefs = new Set(
  db.query<{ ref: string }, []>("SELECT source_ref AS ref FROM memories").all().map((r) => r.ref),
);
db.close();

for (const testCase of cases) {
  const ids = new Set<string>();

  for (const message of testCase.messages) {
    if (ids.has(message.id)) {
      console.log(`DROP ${testCase.id}: duplicate message ${message.id}`);
      continue;
    }
    ids.add(message.id);
    const ref = `${testCase.id}#${message.id}`;
    if (savedRefs.has(ref)) continue;
    store.add({
      text: message.text,
      source: { kind: "conversation", ref },
      scope: SCOPE,
    });
  }

  for (const { question, type, expected } of testCase.questions) {
    const returned = store
      .search(question, { scope: SCOPE, limit: LIMIT })
      .map((r) => r.memory.source.ref);
    const expectedRefs = expected.map((id) => `${testCase.id}#${id}`);
    recalls.push(recallAtK(expectedRefs, returned, 5));

    const refs = new Set(returned);
    const score = (scores[type] ??= { found: 0, total: 0 });

    for (const id of expected) {
      if (!ids.has(id)) throw new Error(`${testCase.id}: unknown expected ID ${id}`);
      score.total++;
      if (refs.has(`${testCase.id}#${id}`)) score.found++;
      else console.log(`MISS ${testCase.id} ${id}: ${question}`);
    }
  }
}

store.close();

function report(label: string, found: number, total: number) {
  const percent = total ? Math.round((found / total) * 100) : 0;
  console.log(`${label}: ${found}/${total} (${percent}%)`);
}

let found = 0;
let total = 0;
for (const [type, score] of Object.entries(scores)) {
  report(type, score.found, score.total);
  found += score.found;
  total += score.total;
}
report("overall", found, total);

const macro = recalls.reduce((sum, recall) => sum + recall, 0) / recalls.length;
console.log(`macro recall@5: ${Math.round(macro * 100)}%`);
