import React, { type ComponentProps, type FC } from "react";
import { defaultAvatarConfiguration } from "@/lib/avatar/defaults";
import type { AvatarConfiguration } from "@/types/avatar";
import { PixelAvatar } from "./pixel-avatar";

export const StudentAvatar: FC<
  Omit<ComponentProps<typeof PixelAvatar>, "configuration"> & {
    configuration?: AvatarConfiguration | null;
  }
> = ({ configuration, size = 32, ...presentation }) => (
  <PixelAvatar
    configuration={configuration ?? defaultAvatarConfiguration}
    size={size}
    {...presentation}
  />
);
