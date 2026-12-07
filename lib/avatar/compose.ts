import {
  AVATAR_LAYER_ORDER,
  avatarAccessories,
  avatarBodies,
  avatarColors,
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
