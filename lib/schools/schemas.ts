import { z } from "zod";

export const createSchoolSchema = z.strictObject({ requestId: z.uuid() });
export const createTeacherSchema = z.strictObject({
  requestId: z.uuid(),
  schoolCode: z.string().regex(/^[0-9A-F]{4}$/),
});

export const schoolResultSchema = z.object({
  id: z.string(),
  schoolCode: z.string(),
});
export const teacherResultSchema = z.object({
  id: z.string(),
  schoolCode: z.string(),
  personalCode: z.string(),
});

export type AdminSchool = z.infer<typeof schoolResultSchema> & {
  teachers: z.infer<typeof teacherResultSchema>[];
  pendingTeachers: { id: string }[];
};
