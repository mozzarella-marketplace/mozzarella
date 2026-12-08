import React, { type FC } from "react";
import { AVATAR_GRID } from "@/consts/avatar";
import { composeAvatar } from "@/lib/avatar/compose";
import type { AvatarArtwork, AvatarConfiguration } from "@/types/avatar";

type AvatarPresentation = {
  size?: number;
  label?: string;
  className?: string;
  viewBox?: { x: number; y: number; width: number; height: number };
};

export const PixelAvatarArtwork: FC<
  AvatarPresentation & { artwork: AvatarArtwork }
> = ({
  artwork: { colors, layers },
  size = 128,
  label,
  className,
  viewBox = { x: 0, y: 0, ...AVATAR_GRID },
}) => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      data-pixel-avatar
      viewBox={`${viewBox.x} ${viewBox.y} ${viewBox.width} ${viewBox.height}`}
      width={size}
      height={(size * viewBox.height) / viewBox.width}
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
