import "server-only";
import { logger } from "@/lib/logging/logger";
import type { AvatarConfiguration } from "@/types/avatar";
import { storedAvatarConfigurationSchema } from "./configuration";
import { defaultAvatarConfiguration } from "./defaults";

export const getStudentAvatarConfiguration = (
  storedConfiguration: unknown,
): AvatarConfiguration => {
  if (storedConfiguration == null) {
    return structuredClone(defaultAvatarConfiguration);
  }

  const result = storedAvatarConfigurationSchema.safeParse(storedConfiguration);

  if (result.success) {
    const configuration = result.data;
    if (configuration.accessories.includes("headphones")) {
      return {
        ...configuration,
        accessories: configuration.accessories.filter(
          (accessory) => accessory !== "earrings",
        ),
      };
    }
    return configuration;
  }

  logger.error("Stored student avatar configuration is invalid; using default");
  return structuredClone(defaultAvatarConfiguration);
};
