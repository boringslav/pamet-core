import type { EvalResults, QuestionType, Scores } from "./schema";

// Usage: bun eval/diff.ts [<before.json> <after.json>]
// With no arguments, compares the two most recent runs in eval/results.

type Question = EvalResults["questions"][number];
type Metric = keyof Scores;

const METRICS: Metric[] = ["recall@1", "recall@5", "recall@10", "allFound@10"];
const TYPES: QuestionType[] = ["same-words", "paraphrase", "multi-hop"];

export type QuestionChange = {
  caseId: string;
  question: string;
  type: QuestionType;
  /** after minus before, for each metric that moved */
  deltas: Partial<Record<Metric, number>>;
};

export type ResultsDiff = {
  /** false when the two runs used different cases.json, so the type scores may differ without search changing */
  sameCases: boolean;
  byType: Record<
    QuestionType,
    {
      before: { count: number; scores: Scores | null };
      after: { count: number; scores: Scores | null };
    }
  >;
  better: QuestionChange[];
  worse: QuestionChange[];
  /** some metrics rose and others fell */
  mixed: QuestionChange[];
  added: Question[];
  removed: Question[];
};

// The question text alone can repeat across cases.
const keyOf = (q: Question) => `${q.caseId}\u0000${q.question}`;

export function diffResults(before: EvalResults, after: EvalResults): ResultsDiff {
  const beforeByKey = new Map(before.questions.map((q) => [keyOf(q), q]));
  const afterKeys = new Set(after.questions.map(keyOf));

  const diff: ResultsDiff = {
    sameCases: before.casesHash === after.casesHash,
    byType: Object.fromEntries(
      TYPES.map((type) => [type, { before: before.byType[type], after: after.byType[type] }]),
    ) as ResultsDiff["byType"],
    better: [],
    worse: [],
    mixed: [],
    added: [],
    removed: before.questions.filter((q) => !afterKeys.has(keyOf(q))),
  };

  for (const now of after.questions) {
    const was = beforeByKey.get(keyOf(now));
    if (!was) {
      diff.added.push(now);
      continue;
    }

    const deltas: QuestionChange["deltas"] = {};
    for (const metric of METRICS) {
      const delta = now.scores[metric] - was.scores[metric];
      if (delta !== 0) deltas[metric] = delta;
    }
    const moves = Object.values(deltas);
    if (moves.length === 0) continue;

    // A question whose type was relabelled is listed under its new type.
    const change = { caseId: now.caseId, question: now.question, type: now.type, deltas };
    const rose = moves.some((d) => d > 0);
    const fell = moves.some((d) => d < 0);
    if (rose && fell) diff.mixed.push(change);
    else if (rose) diff.better.push(change);
    else diff.worse.push(change);
  }

  return diff;
}

const percent = (value: number) => `${Math.round(value * 100)}%`;
const points = (delta: number) => {
  const rounded = Math.round(delta * 100);
  return rounded > 0 ? `+${rounded}` : `${rounded}`;
};

function formatScore(before: Scores | null, after: Scores | null, metric: Metric): string {
  if (!before || !after) {
    return `${metric} ${before ? percent(before[metric]) : "-"} → ${after ? percent(after[metric]) : "-"}`;
  }
  const delta = after[metric] - before[metric];
  const change = delta === 0 ? "" : ` (${points(delta)})`;
  return `${metric} ${percent(before[metric])} → ${percent(after[metric])}${change}`;
}

function formatChange({ caseId, question, deltas }: QuestionChange): string {
  const moved = Object.entries(deltas)
    .map(([metric, delta]) => `${metric} ${points(delta)}`)
    .join(", ");
  return `  ${caseId}: ${question}  [${moved}]`;
}

export function formatDiff(diff: ResultsDiff, beforeName: string, afterName: string): string {
  const lines: string[] = [`${beforeName} → ${afterName}`];

  if (!diff.sameCases) {
    lines.push(
      "WARNING: the runs used different cases.json, so a score can move without search changing.",
    );
  }

  for (const type of TYPES) {
    const { before, after } = diff.byType[type];
    const count = before.count === after.count ? `${after.count}` : `${before.count} → ${after.count}`;
    lines.push("", `${type} (${count})`);
    lines.push(`  ${METRICS.map((m) => formatScore(before.scores, after.scores, m)).join("  ")}`);

    const sections: [string, QuestionChange[]][] = [
      ["better", diff.better],
      ["worse", diff.worse],
      ["mixed", diff.mixed],
    ];
    for (const [label, changes] of sections) {
      const ofType = changes.filter((c) => c.type === type);
      if (ofType.length === 0) continue;
      lines.push(` ${label}:`, ...ofType.map(formatChange));
    }
  }

  const listed: [string, Question[]][] = [
    ["added", diff.added],
    ["removed", diff.removed],
  ];
  for (const [label, questions] of listed) {
    if (questions.length === 0) continue;
    lines.push("", `${label} (${questions.length}):`);
    lines.push(...questions.map((q) => `  ${q.caseId} [${q.type}]: ${q.question}`));
  }

  return lines.join("\n");
}

/** The two most recent runs in eval/results, by when they ran, oldest first. */
async function latestTwoRuns(): Promise<string[]> {
  const dir = new URL("./results/", import.meta.url).pathname;
  const runs: { path: string; ranAt: string }[] = [];
  for await (const name of new Bun.Glob("*.json").scan(dir)) {
    const path = `${dir}${name}`;
    const { ranAt }: EvalResults = await Bun.file(path).json();
    runs.push({ path, ranAt });
  }
  runs.sort((a, b) => a.ranAt.localeCompare(b.ranAt));
  return runs.slice(-2).map((run) => run.path);
}

if (import.meta.main) {
  const args = Bun.argv.slice(2);
  const paths = args.length === 0 ? await latestTwoRuns() : args;
  const [beforePath, afterPath] = paths;
  if (paths.length !== 2 || !beforePath || !afterPath) {
    console.error(
      args.length === 0
        ? "Need at least two runs in eval/results to compare."
        : "Usage: bun eval/diff.ts [<before.json> <after.json>]",
    );
    process.exit(1);
  }
  const before: EvalResults = await Bun.file(beforePath).json();
  const after: EvalResults = await Bun.file(afterPath).json();
  const name = (path: string) => path.split("/").at(-1) ?? path;
  console.log(formatDiff(diffResults(before, after), name(beforePath), name(afterPath)));
}
