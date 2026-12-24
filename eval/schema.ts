import { z } from "zod";


/**
 * BM25 does exact match on the words so paraphrasing is not supported.
 */
export const CaseSchema = z.object({
  id: z.string().min(1),
  messages: z.array(z.object({ id: z.string().min(1), text: z.string().min(1) })).min(1),
  questions: z
    .array(
      z.object({
        question: z.string().min(1),
        type: z.enum(["same-words", "paraphrase", "multi-hop"]),
        expected: z.array(z.string()).min(1),
      }),
    )
    .min(1),
});

export const CasesSchema = z.array(CaseSchema);

export type QuestionType = z.infer<typeof CaseSchema>["questions"][number]["type"];

export type Scores = {
  "recall@1": number;
  "recall@5": number;
  "recall@10": number;
  "allFound@10": number;
};

/** `scores` is null when there are no questions of the type. */
export type TypeScores = { count: number; scores: Scores | null };

/** Contents of eval/results/<suite>-<method>-<ranAt>.json, one file per run */
export type EvalResults = {
  suite: string;
  method: string;
  /** When the run started, as an ISO 8601 UTC time. Also in the file name. */
  ranAt: string;
  /** Hash of the cases file. Runs are only comparable if it matches. */
  casesHash: string;
  /** Macro averages for each question type. */
  byType: Record<QuestionType, TypeScores>;
  questions: {
    caseId: string;
    question: string;
    type: QuestionType;
    expected: string[];
    /** Refs search gave back, best first. */
    returned: string[];
    missed: string[];
    scores: Scores;
  }[];
};
