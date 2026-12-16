import { isSameOriginRequest } from "@/lib/auth/csrf";
import { AuthError, requireAuth } from "@/lib/auth/current-user";
import { createIntroSeenHandler } from "@/lib/intro/seen-handler";
import { logger } from "@/lib/logging/logger";
import { prisma } from "@/prisma/prisma";

export const POST = createIntroSeenHandler({
  isSameOriginRequest,
  requireAuth,
  getAuthFailureStatus: (error) =>
    error instanceof AuthError ? error.status : null,
  saveSeen: async (userId) => {
    await prisma.user.update({
      where: { id: userId },
      data: { hasSeenIntro: true },
    });
  },
  logError: (message) => logger.error(message),
});
