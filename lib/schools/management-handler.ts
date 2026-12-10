import { z } from "zod";
import type { CurrentUser } from "@/lib/auth/current-user";
import { isPlatformAdmin, isSchoolTeacher } from "@/lib/auth/user-roles";
import { getMessages } from "@/lib/i18n/messages";
import { readJsonBody } from "@/lib/http/json-body";
import { jsonResponse } from "@/lib/http/json-response";
import {
  createSchoolAccountSchema,
  createSchoolInputSchema,
  updateSchoolSchema,
  manageSchoolAccountSchema,
} from "./schemas";
import { ProvisioningError } from "./provisioning";

const requestSchema = z.discriminatedUnion("kind", [
  createSchoolInputSchema.extend({ kind: z.literal("school") }),
  updateSchoolSchema.extend({ kind: z.literal("updateSchool") }),
  createSchoolAccountSchema.extend({ kind: z.literal("teacher") }),
  createSchoolAccountSchema.extend({ kind: z.literal("student") }),
  manageSchoolAccountSchema.extend({ kind: z.literal("removeAccount") }),
]);

export const createSchoolManagementHandler =
  (dependencies: {
    isSameOriginRequest: (request: Request) => boolean;
    requireAuth: () => Promise<Pick<CurrentUser, "id" | "role" | "schoolCode">>;
    getAuthFailureStatus: (error: unknown) => number | null;
    createSchool: (input: {
      requestId: string;
      name: string;
      city: string;
    }) => Promise<object>;
    updateSchool: (input: {
      schoolCode: string;
      name: string;
      city: string;
    }) => Promise<object>;
    createTeacher: (input: {
      requestId: string;
      schoolCode: string;
    }) => Promise<object>;
    createStudent: (input: {
      requestId: string;
      schoolCode: string;
    }) => Promise<object>;
    logError: (message: string) => void;
    removeAccount: (input: {
      schoolCode: string;
      accountId: string;
    }) => Promise<object>;
  }) =>
  async (request: Request) => {
    const messages = getMessages().admin;
    if (!dependencies.isSameOriginRequest(request)) {
      return jsonResponse({ error: messages.invalidRequest }, 403);
    }

    try {
      const user = await dependencies.requireAuth();
      const isAdmin = isPlatformAdmin(user);
      if (!isAdmin && !isSchoolTeacher(user))
        return jsonResponse({ error: messages.accessDenied }, 403);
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
      if (
        !isAdmin &&
        (input.data.kind === "school" ||
          input.data.schoolCode !== user.schoolCode)
      )
        return jsonResponse({ error: messages.accessDenied }, 403);
      if (
        input.data.kind === "removeAccount" &&
        input.data.accountId === user.id
      )
        return jsonResponse({ error: messages.cannotRemoveSelf }, 403);
      if (input.data.kind === "removeAccount") {
        const result = await dependencies.removeAccount({
          schoolCode: input.data.schoolCode,
          accountId: input.data.accountId,
        });
        return jsonResponse(result, 200);
      }
      const result =
        input.data.kind === "school"
          ? await dependencies.createSchool({
              requestId: input.data.requestId,
              name: input.data.name,
              city: input.data.city,
            })
          : input.data.kind === "updateSchool"
            ? await dependencies.updateSchool({
                schoolCode: input.data.schoolCode,
                name: input.data.name,
                city: input.data.city,
              })
            : input.data.kind === "teacher"
              ? await dependencies.createTeacher({
                  requestId: input.data.requestId,
                  schoolCode: input.data.schoolCode,
                })
              : await dependencies.createStudent({
                  requestId: input.data.requestId,
                  schoolCode: input.data.schoolCode,
                });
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
                ? messages.accountNotFound
                : messages.conflict,
          },
          error.status,
        );
      }
      dependencies.logError("School management operation failed");
      return jsonResponse({ error: messages.retryFailure }, 503);
    }
  };
