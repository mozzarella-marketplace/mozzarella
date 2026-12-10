"use client";

import type { FC, ReactElement } from "react";
import { Tooltip as TooltipPrimitive } from "radix-ui";

export const Tooltip: FC<{
  content: string;
  children: ReactElement;
}> = ({ content, children }) => (
  <TooltipPrimitive.Provider delayDuration={1000}>
    <TooltipPrimitive.Root>
      <TooltipPrimitive.Trigger asChild>{children}</TooltipPrimitive.Trigger>
      <TooltipPrimitive.Portal>
        <TooltipPrimitive.Content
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
