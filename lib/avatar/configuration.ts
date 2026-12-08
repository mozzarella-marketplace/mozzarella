import { z } from "zod";
import { avatarOptions } from "./options";

export const storedAvatarConfigurationSchema = z.strictObject({
  body: z.enum(avatarOptions.body),
  eyes: z.enum(avatarOptions.eyes),
  mouth: z.enum(avatarOptions.mouth),
  accessories: z
    .array(z.enum(avatarOptions.accessories))
    .max(avatarOptions.accessories.length)
    .refine((accessories) => new Set(accessories).size === accessories.length),
});

export const avatarConfigurationSchema = storedAvatarConfigurationSchema.refine(
  ({ accessories }) =>
    !accessories.includes("headphones") || !accessories.includes("earrings"),
);
