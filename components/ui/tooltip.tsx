"use client";

import type { FC, ReactElement } from "react";
import { useEffect, useState } from "react";
import { Tooltip as TooltipPrimitive } from "radix-ui";

export const Tooltip: FC<{
  content: string;
  children: ReactElement;
  disabled?: boolean;
  side?: "top" | "right" | "bottom" | "left";
  align?: "start" | "center" | "end";
}> = ({
  content,
  children,
  disabled = false,
  side = "top",
  align = "center",
}) => {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (disabled) setOpen(false);
  }, [disabled]);

  return (
    <TooltipPrimitive.Provider delayDuration={1000}>
      <TooltipPrimitive.Root
        open={!disabled && open}
        onOpenChange={(nextOpen) => {
          if (!disabled) setOpen(nextOpen);
        }}
      >
        <TooltipPrimitive.Trigger asChild>{children}</TooltipPrimitive.Trigger>
        <TooltipPrimitive.Portal>
          <TooltipPrimitive.Content
            side={side}
            align={align}
            sideOffset={6}
            className="tooltip-content z-50 max-w-(--radix-tooltip-content-available-width) rounded-control border border-border bg-background px-control py-2 text-label font-medium break-words text-foreground shadow-floating"
          >
            {content}
            <TooltipPrimitive.Arrow
              width={12}
              height={6}
              className="fill-background stroke-border"
            />
          </TooltipPrimitive.Content>
        </TooltipPrimitive.Portal>
      </TooltipPrimitive.Root>
    </TooltipPrimitive.Provider>
  );
};
