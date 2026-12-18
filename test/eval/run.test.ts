import { test, expect } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { EvalResults } from "../../eval/schema";

// The runner rebuilds eval.db in the project root and rewrites the results file,
// so run a copy in a temp folder and leave the working tree alone.
test("every question searches the memories of every case", async () => {
  const root = new URL("../../", import.meta.url).pathname;
  const dir = await mkdtemp(join(tmpdir(), "pamet-eval-"));
  try {
    for (const path of ["eval", "src", "package.json"]) {
      await Bun.$`cp -r ${join(root, path)} ${dir}`;
    }
    await Bun.$`ln -s ${join(root, "node_modules")} ${join(dir, "node_modules")}`;

    const run = await Bun.$`bun eval/run.ts`.cwd(dir).quiet();
    expect(run.exitCode).toBe(0);

    const results: EvalResults = await Bun.file(join(dir, "eval/results/handwritten-bm25.json")).json();
    const caseIds = [...new Set(results.questions.map((q) => q.caseId))];
    const firstCase = results.questions.filter((q) => q.caseId === caseIds[0]);

    // If only the first case were loaded, its questions could only return its own refs.
    const returnedFromLaterCases = firstCase.some((q) =>
      q.returned.some((ref) => !ref.startsWith(`${caseIds[0]}#`)),
    );
    expect(returnedFromLaterCases).toBe(true);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
