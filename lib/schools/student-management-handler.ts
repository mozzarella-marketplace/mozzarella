import { getMessages } from "@/lib/i18n/messages";
import { readJsonBody } from "@/lib/http/json-body";
import { jsonResponse } from "@/lib/http/json-response";
import { createSchoolSchema } from "./schemas";
import { ProvisioningError } from "./provisioning";

export const createStudentManagementHandler =
  (dependencies: {
    isSameOriginRequest: (request: Request) => boolean;
    requireTeacherAuth: () => Promise<{ schoolCode: string }>;
    getAuthFailureStatus: (error: unknown) => number | null;
    createStudent: (input: {
      requestId: string;
      schoolCode: string;
    }) => Promise<object>;
    logError: (message: string) => void;
  }) =>
  async (request: Request) => {
    const messages = getMessages().teacher;
    if (!dependencies.isSameOriginRequest(request)) {
      return jsonResponse({ error: messages.invalidRequest }, 403);
    }

    try {
      const teacher = await dependencies.requireTeacherAuth();
      const body = await readJsonBody(request, 1024);
      if (body.kind !== "valid") {
        return jsonResponse(
          { error: messages.invalidRequest },
          body.kind === "too_large" ? 413 : 400,
        );
      }
      const input = createSchoolSchema.safeParse(body.body);
      if (!input.success)
        return jsonResponse({ error: messages.invalidRequest }, 400);
      const student = await dependencies.createStudent({
        requestId: input.data.requestId,
        schoolCode: teacher.schoolCode,
      });
      return jsonResponse(student, 200);
    } catch (error) {
      const authStatus = dependencies.getAuthFailureStatus(error);
      if (authStatus !== null) {
        return jsonResponse({ error: messages.accessDenied }, authStatus);
      }
      if (error instanceof ProvisioningError && error.status !== 503) {
        return jsonResponse({ error: messages.conflict }, error.status);
      }
      dependencies.logError("Student account provisioning failed");
      return jsonResponse({ error: messages.retryFailure }, 503);
    }
  };
