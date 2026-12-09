import { avatarConfigurationSchema } from "./configuration";
import type { AvatarConfiguration } from "@/types/avatar";
import { getMessages } from "@/lib/i18n/messages";
import { readJsonBody } from "@/lib/http/json-body";
import { jsonResponse } from "@/lib/http/json-response";

const MAX_REQUEST_BYTES = 2_048;

export type AvatarConfigurationUpdateDependencies = {
  isSameOriginRequest: (request: Request) => boolean;
  requireStudentAuth: () => Promise<{ id: string }>;
  getAuthFailureStatus: (error: unknown) => number | null;
  saveConfiguration: (
    userId: string,
    configuration: AvatarConfiguration,
  ) => Promise<AvatarConfiguration | null>;
  logError: (message: string) => void;
};

export const createAvatarConfigurationUpdateHandler =
  (dependencies: AvatarConfigurationUpdateDependencies) =>
  async (request: Request): Promise<Response> => {
    const messages = getMessages().factoryShop.api;

    if (!dependencies.isSameOriginRequest(request)) {
      return jsonResponse({ error: messages.invalidRequest }, 403);
    }

    try {
      const user = await dependencies.requireStudentAuth();
      const body = await readJsonBody(request, MAX_REQUEST_BYTES);

      if (body.kind !== "valid") {
        return jsonResponse(
          { error: messages.invalidRequest },
          body.kind === "too_large" ? 413 : 400,
        );
      }

      const parsed = avatarConfigurationSchema.safeParse(body.body);

      if (!parsed.success) {
        return jsonResponse({ error: messages.invalidRequest }, 400);
      }

      const configuration = await dependencies.saveConfiguration(
        user.id,
        parsed.data,
      );

      if (!configuration) {
        return jsonResponse({ error: messages.notOwned }, 403);
      }

      return jsonResponse({ configuration }, 200);
    } catch (error) {
      const authFailureStatus = dependencies.getAuthFailureStatus(error);

      if (authFailureStatus !== null) {
        return jsonResponse({ error: messages.unavailable }, authFailureStatus);
      }

      dependencies.logError("Student avatar update failed");
      return jsonResponse({ error: messages.saveFailed }, 500);
    }
  };
