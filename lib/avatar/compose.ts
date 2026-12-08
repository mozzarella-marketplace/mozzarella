import {
  AVATAR_LAYER_ORDER,
  avatarAccessories,
  avatarBodies,
  avatarColors,
  avatarEarringPixels,
  avatarEyes,
  avatarMouths,
} from "@/consts/avatar";
import type {
  AvatarArtwork,
  AvatarConfiguration,
  AvatarLayers,
} from "@/types/avatar";
import { avatarOptions } from "./options";

export const composeAvatar = (
  configuration: AvatarConfiguration,
): AvatarArtwork => {
  const components: AvatarLayers[] = [
    avatarBodies[configuration.body],
    avatarEyes[configuration.eyes],
    avatarMouths[configuration.mouth],
    ...avatarOptions.accessories
      .filter((accessory) => configuration.accessories.includes(accessory))
      .map((accessory) =>
        avatarAccessories[accessory](avatarBodies[configuration.body]),
      ),
  ];
  return {
    colors: avatarColors,
    layers: AVATAR_LAYER_ORDER.map((name) => ({
      name,
      pixels: components.flatMap((component) => component[name] ?? []),
    })),
  };
};

export const composeAvatarAccessory = (
  accessory: (typeof avatarOptions.accessories)[number],
  body: AvatarConfiguration["body"],
): AvatarArtwork => {
  const avatarBody = avatarBodies[body];
  const layers: AvatarLayers =
    accessory === "earrings"
      ? {
          accessories: [12, 19].flatMap((x) =>
            avatarEarringPixels(x, avatarBody.ears.y),
          ),
        }
      : avatarAccessories[accessory]();

  return {
    colors: avatarColors,
    layers: AVATAR_LAYER_ORDER.map((name) => ({
      name,
      pixels: layers[name] ?? [],
    })),
  };
};
