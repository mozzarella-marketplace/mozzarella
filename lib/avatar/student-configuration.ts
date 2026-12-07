import "server-only";
import { logger } from "@/lib/logging/logger";
import type { AvatarConfiguration } from "@/types/avatar";
import { avatarConfigurationSchema } from "./configuration";
import { defaultAvatarConfiguration } from "./defaults";

export const getStudentAvatarConfiguration = (
  storedConfiguration: unknown,
): AvatarConfiguration => {
  if (storedConfiguration == null) {
    return structuredClone(defaultAvatarConfiguration);
  }

  const result = avatarConfigurationSchema.safeParse(storedConfiguration);

  if (result.success) {
    return result.data;
  }

  logger.error("Stored student avatar configuration is invalid; using default");
  return structuredClone(defaultAvatarConfiguration);
};
