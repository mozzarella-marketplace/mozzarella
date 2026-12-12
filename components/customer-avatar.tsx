import React, { type FC } from "react";
export const CustomerAvatar: FC<{
  avatar: string;
  isCompleted?: boolean;
}> = ({ avatar, isCompleted = false }) => {
  return (
    <span
      aria-hidden="true"
      className={`flex size-14 shrink-0 items-center justify-center rounded-tile text-heading ${
        isCompleted ? "bg-background/70" : "bg-secondary"
      }`}
    >
      {avatar}
    </span>
  );
};
