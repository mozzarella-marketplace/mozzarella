import { z } from "zod";

export const createSchoolSchema = z.strictObject({ requestId: z.uuid() });
const schoolDetailsSchema = {
  name: z.string().trim().min(1).max(100),
  city: z.string().trim().min(1).max(100),
};
export const createSchoolInputSchema =
  createSchoolSchema.extend(schoolDetailsSchema);
export const updateSchoolSchema = z.strictObject({
  schoolCode: z.string().regex(/^[0-9A-F]{4}$/),
  ...schoolDetailsSchema,
});
export const createSchoolAccountSchema = z.strictObject({
  requestId: z.uuid(),
  schoolCode: z.string().regex(/^[0-9A-F]{4}$/),
});

export const schoolResultSchema = z.object({
  id: z.string(),
  schoolCode: z.string(),
  name: z.string(),
  city: z.string(),
});
export const schoolAccountResultSchema = z.object({
  id: z.string(),
  schoolCode: z.string(),
  personalCode: z.string(),
});

export const manageSchoolAccountSchema = z.strictObject({
  schoolCode: z.string().regex(/^[0-9A-F]{4}$/),
  accountId: z.string().min(1).max(100),
});

export type AdminSchoolSummary = z.infer<typeof schoolResultSchema> & {
  studentCount: number;
  teacherCount: number;
};

export type SchoolAccount = z.infer<typeof schoolAccountResultSchema> & {
  role: "teacher" | "student";
};

export type AdminSchool = z.infer<typeof schoolResultSchema> & {
  accounts: SchoolAccount[];
  pendingTeachers: { id: string }[];
  pendingStudents: { id: string }[];
};
