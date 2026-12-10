import * as React from "react";
import type { FC } from "react";
import { cn } from "./cn";

const Input: FC<
  React.ComponentProps<"input"> & {
    variant?: "default" | "inline";
  }
> = ({ className, type, variant = "default", ...props }) => (
  <input
    type={type}
    data-slot="input"
    className={cn(
      "w-full min-w-0 outline-none placeholder:text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:outline-2 aria-invalid:outline-destructive",
      variant === "inline"
        ? "block rounded-none border-0 bg-transparent p-0 shadow-[inset_0_calc(-1*var(--border-width-default))_0_var(--color-border)]"
        : "h-9 rounded-control border border-border bg-background px-content py-control text-body",
      className,
    )}
    {...props}
  />
);

export { Input };
