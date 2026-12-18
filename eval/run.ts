import { Database } from "bun:sqlite";
import { openMemoryStore } from "../src/memory/store";
import rawCases from "./cases.json";
import { allFoundAtK, recallAtK } from "./metrics";
import { CasesSchema, type EvalResults } from "./schema";

// Deep enough for the largest k that gets scored.
const LIMIT = 10;
// Every hand-written case shares one user, so the cases act as each other's distractors.
const SCOPE = { userId: "handwritten" };
const cases = CasesSchema.parse(rawCases);
const scores: Record<string, { found: number; total: number }> = {};
// One entry per question, for the results file.
const questions: EvalResults["questions"] = [];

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
    questions.push({
      caseId: testCase.id,
      question,
      type,
      expected: expectedRefs,
      returned,
      missed: expectedRefs.filter((ref) => !returned.includes(ref)),
      scores: {
        "recall@1": recallAtK(expectedRefs, returned, 1),
        "recall@5": recallAtK(expectedRefs, returned, 5),
        "recall@10": recallAtK(expectedRefs, returned, 10),
        "allFound@10": allFoundAtK(expectedRefs, returned, 10),
      },
    });

    // The counters below report top 5.
    const refs = new Set(returned.slice(0, 5));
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

const macro = questions.reduce((sum, q) => sum + q.scores["recall@5"], 0) / questions.length;
console.log(`macro recall@5: ${Math.round(macro * 100)}%`);
