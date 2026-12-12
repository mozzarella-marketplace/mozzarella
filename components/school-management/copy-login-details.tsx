"use client";

import { Check, Copy } from "lucide-react";
import { useEffect, useRef, useState, type FC } from "react";
import { Button } from "@/components/ui/button";
import { getMessages } from "@/lib/i18n/messages";

export const CopyLoginDetails: FC<{
  schoolCode: string;
  personalCode: string;
  appUrl?: string;
  onCopied: () => void;
}> = ({ schoolCode, personalCode, appUrl, onCopied }) => {
  const messages = getMessages().admin;
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);
  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timeout.current) clearTimeout(timeout.current);
    },
    [],
  );

  const copy = async () => {
    setFailed(false);
    try {
      await navigator.clipboard.writeText(
        messages.welcomeMessage(
          appUrl ?? window.location.origin,
          schoolCode,
          personalCode,
        ),
      );
      if (timeout.current) clearTimeout(timeout.current);
      setCopied(true);
      timeout.current = setTimeout(() => setCopied(false), 1500);
      onCopied();
    } catch {
      setCopied(false);
      setFailed(true);
    }
  };

  return (
    <span className="absolute inset-0 z-10">
      <Button
        type="button"
        variant="ghost"
        className={`h-full w-full rounded-panel ${copied ? "border-success-foreground bg-success-foreground/5 hover:bg-success-foreground/5" : "hover:bg-primary/5"}`}
        aria-label={`${messages.copyCodesForSharing}: ${personalCode}`}
        onClick={() => void copy()}
      >
        <span
          className={`pointer-events-none absolute inset-0 flex items-center justify-center gap-1 rounded-panel bg-background/70 transition-[opacity,backdrop-filter] duration-(--token-duration-emphasis) ease-in-out motion-reduce:transition-none ${failed ? "opacity-0 backdrop-blur-none" : copied ? "text-success-foreground opacity-100 backdrop-blur-sm" : "text-primary opacity-0 backdrop-blur-none group-hover/card:opacity-100 group-hover/card:backdrop-blur-sm group-focus-visible/button:opacity-100 group-focus-visible/button:backdrop-blur-sm"}`}
          aria-hidden="true"
        >
          {copied ? <Check /> : <Copy />}
          {copied ? messages.copiedDetails : messages.copyCodesForSharing}
        </span>
      </Button>
      <span
        role={failed ? "alert" : "status"}
        className={
          failed
            ? "pointer-events-none absolute inset-x-content bottom-content rounded-control bg-background p-control text-caption text-destructive"
            : "sr-only"
        }
      >
        {failed ? messages.copyFailed : copied ? messages.copiedDetails : ""}
      </span>
    </span>
  );
};
