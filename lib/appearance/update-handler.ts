import { z } from "zod";
import { getMessages } from "@/lib/i18n/messages";
import { readJsonBody } from "@/lib/http/json-body";
import { jsonResponse } from "@/lib/http/json-response";
import { appearanceSchema, type Appearance } from "./appearance";

const updateSchema = z.strictObject({ appearance: appearanceSchema });

export const createAppearanceUpdateHandler =
  (dependencies: {
    isSameOriginRequest: (request: Request) => boolean;
    requireStudentAuth: () => Promise<{ id: string }>;
    getAuthFailureStatus: (error: unknown) => number | null;
    saveAppearance: (
      userId: string,
      appearance: Appearance,
    ) => Promise<boolean>;
    logError: (message: string) => void;
  }) =>
  async (request: Request): Promise<Response> => {
    const messages = getMessages().factoryShop.appearanceApi;
    if (!dependencies.isSameOriginRequest(request)) {
      return jsonResponse({ error: messages.invalidRequest }, 403);
    }

    try {
      const user = await dependencies.requireStudentAuth();
      const body = await readJsonBody(request, 1024);
      if (body.kind !== "valid") {
        return jsonResponse(
          { error: messages.invalidRequest },
          body.kind === "too_large" ? 413 : 400,
        );
      }
      const parsed = updateSchema.safeParse(body.body);
      if (!parsed.success)
        return jsonResponse({ error: messages.invalidRequest }, 400);
      const saved = await dependencies.saveAppearance(
        user.id,
        parsed.data.appearance,
      );
      if (!saved) return jsonResponse({ error: messages.notOwned }, 403);
      return jsonResponse({ appearance: parsed.data.appearance }, 200);
    } catch (error) {
      const status = dependencies.getAuthFailureStatus(error);
      if (status !== null)
        return jsonResponse({ error: messages.unavailable }, status);
      dependencies.logError("Student appearance update failed");
      return jsonResponse({ error: messages.saveFailed }, 500);
    }
  };
