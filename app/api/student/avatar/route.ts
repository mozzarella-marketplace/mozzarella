import { isSameOriginRequest } from "@/lib/auth/csrf";
import { AuthError, requireStudentAuth } from "@/lib/auth/current-user";
import { logger } from "@/lib/logging/logger";
import { prisma } from "@/prisma/prisma";
import { createAvatarConfigurationUpdateHandler } from "@/lib/avatar/update-handler";

export const PATCH = createAvatarConfigurationUpdateHandler({
  isSameOriginRequest,
  requireStudentAuth,
  getAuthFailureStatus: (error) =>
    error instanceof AuthError ? error.status : null,
  saveConfiguration: async (userId, configuration) => {
    const result = await prisma.user.updateMany({
      where: {
        id: userId,
        ...(configuration.body === "pizza"
          ? { ownedShopItems: { has: "pizza" } }
          : {}),
        AND: [
          ...(configuration.accessories.includes("earrings")
            ? [{ ownedShopItems: { has: "earrings" } }]
            : []),
          ...(configuration.accessories.includes("mustache")
            ? [{ ownedShopItems: { has: "mustache" } }]
            : []),
        ],
      },
      data: { avatarConfiguration: configuration },
    });
    return result.count === 1 ? configuration : null;
  },
  logError: (message) => logger.error(message),
});
