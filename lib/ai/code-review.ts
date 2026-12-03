import { z } from "zod";

const codeReviewFormatSchema = z.strictObject({
  accepted: z.boolean(),
  reply: z.string(),
});

export const codeReviewOutputSchema = z.toJSONSchema(codeReviewFormatSchema, {
  target: "openapi-3.0",
});

const codeReviewSchema = codeReviewFormatSchema.extend({
  reply: z.string().trim().min(1),
});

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
