import { isSameOriginRequest } from "@/lib/auth/csrf";
import { AuthError, requireAuth } from "@/lib/auth/current-user";
import { avatarConfigurationSchema } from "@/lib/avatar/configuration";
import { logger } from "@/lib/logging/logger";
import { prisma } from "@/prisma/prisma";
import { createAvatarConfigurationUpdateHandler } from "@/lib/avatar/update-handler";

export const PATCH = createAvatarConfigurationUpdateHandler({
  isSameOriginRequest,
  requireAuth,
  getAuthFailureStatus: (error) =>
    error instanceof AuthError ? error.status : null,
  saveConfiguration: async (userId, configuration) => {
    const user = await prisma.user.update({
      where: { id: userId },
      data: { avatarConfiguration: configuration },
      select: { avatarConfiguration: true },
    });

    return avatarConfigurationSchema.parse(user.avatarConfiguration);
  },
  logError: (message) => logger.error(message),
});
