import { getMessages } from "@/lib/i18n/messages";
import { jsonResponse } from "@/lib/http/json-response";

export const createIntroSeenHandler =
  (dependencies: {
    isSameOriginRequest: (request: Request) => boolean;
    requireAuth: () => Promise<{ id: string }>;
    getAuthFailureStatus: (error: unknown) => number | null;
    saveSeen: (userId: string) => Promise<void>;
    logError: (message: string) => void;
  }) =>
  async (request: Request): Promise<Response> => {
    const message = getMessages().townSquare.intro.saveFailed;
    if (!dependencies.isSameOriginRequest(request)) {
      return jsonResponse({ error: message }, 403);
    }

    try {
      const user = await dependencies.requireAuth();
      await dependencies.saveSeen(user.id);
      return jsonResponse({ saved: true }, 200);
    } catch (error) {
      const status = dependencies.getAuthFailureStatus(error);
      if (status !== null) return jsonResponse({ error: message }, status);
      dependencies.logError("Intro progress save failed");
      return jsonResponse({ error: message }, 500);
    }
  };
