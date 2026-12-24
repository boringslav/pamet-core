import { rm } from "node:fs/promises";
import { openMemoryStore } from "../src/memory/store";
import { allFoundAtK, averageByType, recallAtK } from "./metrics";
import { CasesSchema, type EvalResults, type QuestionType } from "./schema";

// Deep enough for the largest k that gets scored.
const LIMIT = 10;
// Every hand-written case shares one user, so the cases act as each other's distractors.
const SCOPE = { userId: "handwritten" };
const SUITE = "handwritten";
const METHOD = "bm25";
const ranAt = new Date().toISOString();
// Hashed and parsed from the same text, so the hash always describes what was run.
const casesText = await Bun.file(new URL("./cases.json", import.meta.url)).text();
const casesHash = new Bun.CryptoHasher("sha256").update(casesText).digest("hex");
const cases = CasesSchema.parse(JSON.parse(casesText));
// One entry per question, for the results file.
const questions: EvalResults["questions"] = [];

// Kept in the project root for DataGrip, and rebuilt on every run so it can't
// hold text that has since changed in cases.json.
const DB_PATH = new URL("../eval.db", import.meta.url).pathname;
for (const suffix of ["", "-wal", "-shm"]) await rm(DB_PATH + suffix, { force: true });
const store = openMemoryStore({ path: DB_PATH });

// Load every case first, so each question searches every memory. Asking a
// case's questions right after loading only that case would let earlier
// questions search fewer memories, with fewer distractors.
const idsByCase = new Map<string, Set<string>>();

for (const testCase of cases) {
  const ids = new Set<string>();
  idsByCase.set(testCase.id, ids);

  for (const message of testCase.messages) {
    if (ids.has(message.id)) {
      console.log(`DROP ${testCase.id}: duplicate message ${message.id}`);
      continue;
    }
    ids.add(message.id);
    store.add({
      text: message.text,
      source: { kind: "conversation", ref: `${testCase.id}#${message.id}` },
      scope: SCOPE,
    });
  }
}

for (const testCase of cases) {
  const ids = idsByCase.get(testCase.id)!;

  for (const { question, type, expected } of testCase.questions) {
    const returned = store
      .search(question, { scope: SCOPE, limit: LIMIT })
      .map((r) => r.memory.source.ref);
    for (const id of expected) {
      if (!ids.has(id)) throw new Error(`${testCase.id}: unknown expected ID ${id}`);
    }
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
  }
}

store.close();

function summarize(type: QuestionType) {
  return averageByType(questions.filter((q) => q.type === type).map((q) => q.scores));
}

const results: EvalResults = {
  suite: SUITE,
  method: METHOD,
  ranAt,
  casesHash,
  byType: {
    "same-words": summarize("same-words"),
    paraphrase: summarize("paraphrase"),
    "multi-hop": summarize("multi-hop"),
  },
  questions,
};

for (const { caseId, question, missed } of questions) {
  for (const ref of missed) console.log(`MISS ${ref} (${caseId}, not in top ${LIMIT}): ${question}`);
}

const percent = (value: number) => `${Math.round(value * 100)}%`;
for (const [type, { count, scores }] of Object.entries(results.byType)) {
  const summary = scores
    ? Object.entries(scores).map(([metric, value]) => `${metric} ${percent(value)}`).join("  ")
    : "no questions";
  console.log(`${type} (${count}): ${summary}`);
}

// One file per run, never overwritten. Colons are not allowed in file names on every
// system, and with them replaced the names still sort oldest first.
const resultsUrl = new URL(`./results/${SUITE}-${METHOD}-${ranAt.replaceAll(":", "-")}.json`, import.meta.url);
await Bun.write(resultsUrl, `${JSON.stringify(results, null, 2)}\n`);
