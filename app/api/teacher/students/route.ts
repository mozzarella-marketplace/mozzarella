import { isSameOriginRequest } from "@/lib/auth/csrf";
import { AuthError, requireTeacherAuth } from "@/lib/auth/current-user";
import { logger } from "@/lib/logging/logger";
import { provisionSchoolAccount } from "@/lib/schools/provision-account";
import { createStudentManagementHandler } from "@/lib/schools/student-management-handler";

export const runtime = "nodejs";

export const POST = createStudentManagementHandler({
  isSameOriginRequest,
  requireTeacherAuth,
  getAuthFailureStatus: (error) =>
    error instanceof AuthError ? error.status : null,
  createStudent: (input) =>
    provisionSchoolAccount({ ...input, role: "student" }),
  logError: (message) => logger.error(message),
});
