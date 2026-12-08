import { isSameOriginRequest } from "@/lib/auth/csrf";
import { AuthError, requireAuth } from "@/lib/auth/current-user";
import { createAppearanceUpdateHandler } from "@/lib/appearance/update-handler";
import { logger } from "@/lib/logging/logger";
import { prisma } from "@/prisma/prisma";

export const PATCH = createAppearanceUpdateHandler({
  isSameOriginRequest,
  requireAuth,
  getAuthFailureStatus: (error) =>
    error instanceof AuthError ? error.status : null,
  saveAppearance: async (userId, appearance) => {
    await prisma.user.update({ where: { id: userId }, data: { appearance } });
  },
  logError: (message) => logger.error(message),
});
