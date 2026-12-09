import { isSameOriginRequest } from "@/lib/auth/csrf";
import { AuthError, requireStudentAuth } from "@/lib/auth/current-user";
import { createAppearanceUpdateHandler } from "@/lib/appearance/update-handler";
import { logger } from "@/lib/logging/logger";
import { prisma } from "@/prisma/prisma";

export const PATCH = createAppearanceUpdateHandler({
  isSameOriginRequest,
  requireStudentAuth,
  getAuthFailureStatus: (error) =>
    error instanceof AuthError ? error.status : null,
  saveAppearance: async (userId, appearance) => {
    const result = await prisma.user.updateMany({
      where: {
        id: userId,
        ...(appearance === "dark" ? { ownedShopItems: { has: "dark" } } : {}),
      },
      data: { appearance },
    });
    return result.count === 1;
  },
  logError: (message) => logger.error(message),
});
