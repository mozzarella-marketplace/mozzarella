import React, { type FC } from "react";
import { AVATAR_GRID } from "@/consts/avatar";
import { composeAvatar } from "@/lib/avatar/compose";
import type { AvatarArtwork, AvatarConfiguration } from "@/types/avatar";

type AvatarPresentation = {
  size?: number;
  label?: string;
  className?: string;
};

export const PixelAvatarArtwork: FC<
  AvatarPresentation & { artwork: AvatarArtwork }
> = ({ artwork: { colors, layers }, size = 128, label, className }) => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${AVATAR_GRID.width} ${AVATAR_GRID.height}`}
      width={size}
      height={(size * AVATAR_GRID.height) / AVATAR_GRID.width}
      shapeRendering="crispEdges"
      style={{ imageRendering: "pixelated" }}
      className={className}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
    >
      {layers.map(({ name, pixels }) => (
        <g key={name} data-avatar-layer={name}>
          {pixels.map(([x, y, width, height, color], index) => (
            <rect
              key={index}
              x={x}
              y={y}
              width={width}
              height={height}
              fill={colors[color]}
            />
          ))}
        </g>
      ))}
    </svg>
  );
};

export const PixelAvatar: FC<
  AvatarPresentation & { configuration: AvatarConfiguration }
> = ({ configuration, ...presentation }) => (
  <PixelAvatarArtwork
    artwork={composeAvatar(configuration)}
    {...presentation}
  />
);
