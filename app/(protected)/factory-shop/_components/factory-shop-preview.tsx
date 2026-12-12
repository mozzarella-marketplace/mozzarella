"use client";

import type { FC } from "react";
import { PixelAvatar } from "@/components/avatar/pixel-avatar";
import { NightSauce } from "../../_components/night-sauce";
import { Button } from "@/components/ui/button";
import { getMessages } from "@/lib/i18n/messages";
import type { AvatarConfiguration } from "@/types/avatar";

export const FactoryShopPreview: FC<{
  configuration: AvatarConfiguration;
  avatarLabel: string;
  resolvedAppearance: "default" | "dark";
  hasSaveError: boolean;
  saveError: string;
  onRetry: () => void;
}> = ({
  configuration,
  avatarLabel,
  resolvedAppearance,
  hasSaveError,
  saveError,
  onRetry,
}) => {
  const messages = getMessages();
  return (
    <section
      aria-labelledby="factory-shop-preview-heading"
      className="flex w-full max-w-60 flex-col items-center gap-control self-start justify-self-center rounded-panel border-4 border-primary/60 bg-secondary p-content pb-14 text-center shadow-panel content:max-w-72"
    >
      <h2 id="factory-shop-preview-heading" className="text-title font-bold">
        {messages.factoryShop.previewHeading}
      </h2>
      <div className="relative w-36 max-w-full content:w-56">
        <PixelAvatar
          configuration={configuration}
          size={224}
          className="block h-auto w-full"
          label={avatarLabel}
        />
        {resolvedAppearance === "dark" && (
          <>
            <span className="sr-only">
              {messages.factoryShop.activeSauce(messages.factoryShop.darkMode)}
            </span>
            <NightSauce className="absolute end-0 bottom-3 h-auto w-12 content:bottom-6 content:w-16" />
          </>
        )}
      </div>
      {hasSaveError && (
        <div className="flex flex-col items-center gap-2" role="alert">
          <p className="text-label text-destructive">{saveError}</p>
          <Button type="button" variant="ghost" onClick={onRetry}>
            {messages.factoryShop.status.retry}
          </Button>
        </div>
      )}
    </section>
  );
};
