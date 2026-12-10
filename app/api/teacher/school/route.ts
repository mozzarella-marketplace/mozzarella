import { isSameOriginRequest } from "@/lib/auth/csrf";
import { AuthError, requireTeacherAuth } from "@/lib/auth/current-user";
import { logger } from "@/lib/logging/logger";
import { createSchoolManagementHandler } from "@/lib/schools/management-handler";
import { createSchool, updateSchoolDetails } from "@/lib/schools/provisioning";
import {
  provisionSchoolAccount,
  removeSchoolIdentity,
} from "@/lib/schools/provision-account";
import { removeSchoolAccount } from "@/lib/schools/manage-account";
import { prisma } from "@/prisma/prisma";

export const runtime = "nodejs";

export const POST = createSchoolManagementHandler({
  isSameOriginRequest,
  requireAuth: requireTeacherAuth,
  getAuthFailureStatus: (error) =>
    error instanceof AuthError ? error.status : null,
  createSchool: (input) => createSchool(prisma, input),
  updateSchool: (input) => updateSchoolDetails(prisma, input),
  createTeacher: (input) =>
    provisionSchoolAccount({ ...input, role: "teacher" }),
  createStudent: (input) =>
    provisionSchoolAccount({ ...input, role: "student" }),
  removeAccount: (input) =>
    removeSchoolAccount(prisma, input, removeSchoolIdentity),
  logError: (message) => logger.error(message),
});
