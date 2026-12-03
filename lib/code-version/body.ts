import { z } from "zod";
import {
  MAX_CODE_FILENAME_LENGTH,
  MAX_CODE_VERSION_FILES,
  MAX_CODE_VERSION_LENGTH,
} from "@/consts/conversation";

const isValidText = (text: string) =>
  !text.includes("\0") && text.isWellFormed();

export const codeVersionFileSchema = z
  .object({
    name: z
      .string()
      .max(MAX_CODE_FILENAME_LENGTH)
      .refine((name) => name.trim().length > 0 && isValidText(name)),
    content: z.string().max(MAX_CODE_VERSION_LENGTH).refine(isValidText),
  })
  .strict();

export const codeVersionFilesSchema = z
  .array(codeVersionFileSchema)
  .min(1)
  .max(MAX_CODE_VERSION_FILES)
  .refine(
    (files) =>
      files.reduce((total, file) => total + file.content.length, 0) <=
      MAX_CODE_VERSION_LENGTH,
  )
  .refine((files) => files.every((file) => file.content.trim().length > 0));

export const codeVersionBodySchema = z
  .object({ versionId: z.uuid(), files: codeVersionFilesSchema })
  .strict();

export type CodeVersionFile = z.infer<typeof codeVersionFileSchema>;
