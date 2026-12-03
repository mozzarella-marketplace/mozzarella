import { z } from "zod";

const codeReviewSchema = z
  .object({
    accepted: z.boolean(),
    reply: z.string().trim().min(1),
  })
  .strict();

export type CodeReview = z.infer<typeof codeReviewSchema>;

export const parseCodeReview = (text: string) => {
  let value: unknown;

  try {
    value = JSON.parse(text);
  } catch {
    return null;
  }

  const parsed = codeReviewSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
};
