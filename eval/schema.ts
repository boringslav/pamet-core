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
