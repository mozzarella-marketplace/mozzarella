import { isSameOriginRequest } from "@/lib/auth/csrf";
import { AuthError, requireAdminAuth } from "@/lib/auth/current-user";
import { logger } from "@/lib/logging/logger";
import { createSchoolManagementHandler } from "@/lib/schools/management-handler";
import { createSchool } from "@/lib/schools/provisioning";
import { provisionSchoolAccount } from "@/lib/schools/provision-account";
import { prisma } from "@/prisma/prisma";

export const runtime = "nodejs";

export const POST = createSchoolManagementHandler({
  isSameOriginRequest,
  requireAdminAuth,
  getAuthFailureStatus: (error) =>
    error instanceof AuthError ? error.status : null,
  createSchool: (requestId) => createSchool(prisma, requestId),
  createTeacher: (input) =>
    provisionSchoolAccount({ ...input, role: "teacher" }),
  logError: (message) => logger.error(message),
});
