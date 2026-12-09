import { z } from "zod";

const identifierSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{4}$/)
  .transform((identifier) => identifier.toUpperCase());

export const loginSchema = z.object({
  schoolCode: identifierSchema,
  personalCode: identifierSchema,
});

export const loginResponseSchema = z.object({
  role: z.enum(["student", "teacher", "admin"]),
});

export type LoginInput = z.infer<typeof loginSchema>;
