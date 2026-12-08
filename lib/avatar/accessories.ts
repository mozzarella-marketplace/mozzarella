import type { AvatarConfiguration } from "@/types/avatar";

type Accessory = AvatarConfiguration["accessories"][number];

export const toggleAvatarAccessory = (
  accessories: AvatarConfiguration["accessories"],
  accessory: Accessory,
): AvatarConfiguration["accessories"] => {
  if (accessories.includes(accessory)) {
    return accessories.filter((item) => item !== accessory);
  }

  const incompatible =
    accessory === "headphones"
      ? "earrings"
      : accessory === "earrings"
        ? "headphones"
        : null;

  return [...accessories.filter((item) => item !== incompatible), accessory];
};
