"use client";

import React, { type FC, type ReactNode, type RefObject } from "react";
import { Leaf } from "lucide-react";
import { Button } from "@/components/ui/button";
import { shopPrices, type ShopItem } from "@/consts/shop";
import { getMessages } from "@/lib/i18n/messages";

export const purchaseButtonClassName =
  "bg-success-foreground text-background hover:!bg-success-foreground/90 hover:!text-background";

export const FactoryShopTile: FC<{
  label: string;
  artwork: ReactNode;
  isEquipped: boolean;
  ariaLabel: string;
  onSelect: () => void;
  sale?: {
    item: ShopItem;
    isOwned: boolean;
    onPurchase: (trigger: HTMLButtonElement) => void;
  };
  disabled: boolean;
  purchaseTargetRef?: RefObject<HTMLButtonElement | null>;
}> = ({
  label,
  artwork,
  isEquipped,
  ariaLabel,
  onSelect,
  sale,
  disabled,
  purchaseTargetRef,
}) => {
  const messages = getMessages();
  if (sale && !sale.isOwned) {
    return (
      <div className="flex w-full flex-col gap-2 rounded-tile border border-border bg-background p-2 shadow-panel focus-within:border-primary">
        <span className="flex w-full flex-1 flex-col gap-2 rounded-control bg-neutral-soft p-2">
          <span className="block w-full">{artwork}</span>
          <span className="mt-auto text-center text-label font-semibold break-words text-foreground">
            {label}
          </span>
        </span>
        <Button
          ref={purchaseTargetRef}
          type="button"
          variant="ghost"
          className={`w-full !gap-1 !px-2 ${purchaseButtonClassName}`}
          aria-label={messages.factoryShop.buyItem(
            label,
            shopPrices[sale.item],
          )}
          disabled={disabled}
          onClick={(event) => sale.onPurchase(event.currentTarget)}
        >
          <bdi>{messages.factoryShop.purchasePrice(shopPrices[sale.item])}</bdi>
          <Leaf aria-hidden className="size-4 fill-current" />
        </Button>
      </div>
    );
  }

  return (
    <Button
      type="button"
      variant="ghost"
      aria-label={ariaLabel}
      aria-pressed={isEquipped}
      disabled={disabled}
      onClick={onSelect}
      className={`h-auto w-full flex-col gap-1 whitespace-normal rounded-tile border p-2 ${
        isEquipped
          ? "border-primary bg-secondary text-secondary-foreground hover:bg-secondary hover:text-secondary-foreground"
          : "border-border bg-background text-foreground"
      }`}
    >
      {artwork}
      <span className="text-caption font-medium">{label}</span>
    </Button>
  );
};
