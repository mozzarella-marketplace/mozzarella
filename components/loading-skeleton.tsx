import React, { type FC, type ReactNode } from "react";
import { cn } from "@/components/ui/cn";
import { getMessages } from "@/lib/i18n/messages";

export const LoadingState: FC<{ children: ReactNode; className: string }> = ({
  children,
  className,
}) => (
  <div role="status" className={className}>
    <span className="sr-only">{getMessages().app.loading}</span>
    <div aria-hidden="true" className="contents">
      {children}
    </div>
  </div>
);

export const SkeletonBlock: FC<{ className: string }> = ({ className }) => (
  <div
    className={cn(
      "animate-pulse rounded-control bg-secondary motion-reduce:animate-none",
      className,
    )}
  />
);
