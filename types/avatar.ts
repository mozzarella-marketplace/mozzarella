import type { z } from "zod";
import type { avatarConfigurationSchema } from "@/lib/avatar/configuration";

export type AvatarConfiguration = z.infer<typeof avatarConfigurationSchema>;

export type AvatarColor =
  | "ink"
  | "cheese"
  | "crust"
  | "basil"
  | "basilShadow"
  | "tomato"
  | "tomatoShadow"
  | "white"
  | "gold";

export type AvatarPixel = readonly [
  x: number,
  y: number,
  width: number,
  height: number,
  color: AvatarColor,
];

export type AvatarLayerName =
  | "accessoriesBack"
  | "body"
  | "eyes"
  | "mouth"
  | "details"
  | "accessories";

export type AvatarLayers = Partial<
  Record<AvatarLayerName, readonly AvatarPixel[]>
>;

export type AvatarBody = AvatarLayers & {
  ears: { left: number; right: number; y: number; color: AvatarColor };
};

export type AvatarAccessory = (body: AvatarBody) => AvatarLayers;

export type AvatarArtwork = {
  colors: Record<AvatarColor, string>;
  layers: { name: AvatarLayerName; pixels: readonly AvatarPixel[] }[];
};
