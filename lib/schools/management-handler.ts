import { z } from "zod";
import { getMessages } from "@/lib/i18n/messages";
import { readJsonBody } from "@/lib/http/json-body";
import { jsonResponse } from "@/lib/http/json-response";
import { createSchoolSchema, createTeacherSchema } from "./schemas";
import { ProvisioningError } from "./provisioning";

const requestSchema = z.discriminatedUnion("kind", [
  createSchoolSchema.extend({ kind: z.literal("school") }),
  createTeacherSchema.extend({ kind: z.literal("teacher") }),
]);

export const createSchoolManagementHandler =
  (dependencies: {
    isSameOriginRequest: (request: Request) => boolean;
    requireAdminAuth: () => Promise<unknown>;
    getAuthFailureStatus: (error: unknown) => number | null;
    createSchool: (requestId: string) => Promise<object>;
    createTeacher: (input: {
      requestId: string;
      schoolCode: string;
    }) => Promise<object>;
    logError: (message: string) => void;
  }) =>
  async (request: Request) => {
    const messages = getMessages().admin;
    if (!dependencies.isSameOriginRequest(request)) {
      return jsonResponse({ error: messages.invalidRequest }, 403);
    }

    try {
      await dependencies.requireAdminAuth();
      const body = await readJsonBody(request, 1024);
      if (body.kind !== "valid") {
        return jsonResponse(
          { error: messages.invalidRequest },
          body.kind === "too_large" ? 413 : 400,
        );
      }
      const input = requestSchema.safeParse(body.body);
      if (!input.success)
        return jsonResponse({ error: messages.invalidRequest }, 400);
      const result =
        input.data.kind === "school"
          ? await dependencies.createSchool(input.data.requestId)
          : await dependencies.createTeacher(input.data);
      return jsonResponse(result, 200);
    } catch (error) {
      const authStatus = dependencies.getAuthFailureStatus(error);
      if (authStatus !== null) {
        return jsonResponse({ error: messages.accessDenied }, authStatus);
      }
      if (error instanceof ProvisioningError && error.status !== 503) {
        return jsonResponse(
          {
            error:
              error.status === 404
                ? messages.schoolNotFound
                : messages.conflict,
          },
          error.status,
        );
      }
      dependencies.logError("School management operation failed");
      return jsonResponse({ error: messages.retryFailure }, 503);
    }
  };
