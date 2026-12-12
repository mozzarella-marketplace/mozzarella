"use client";

import type { FC, RefObject } from "react";
import { Dialog } from "radix-ui";
import { Button } from "@/components/ui/button";
import { shopPrices, type ShopItem } from "@/consts/shop";
import { getMessages } from "@/lib/i18n/messages";
import { purchaseButtonClassName } from "./factory-shop-tile";

export const FactoryShopPurchaseDialog: FC<{
  purchase: { item: ShopItem; label: string } | null;
  purchasePending: boolean;
  purchaseError: string | null;
  currentBalance: number;
  triggerRef: RefObject<HTMLButtonElement | null>;
  catalogRef: RefObject<HTMLElement | null>;
  onClose: () => void;
  onConfirm: () => void;
  onCollectLeaves: () => void;
}> = ({
  purchase,
  purchasePending,
  purchaseError,
  currentBalance,
  triggerRef,
  catalogRef,
  onClose,
  onConfirm,
  onCollectLeaves,
}) => {
  const { factoryShop } = getMessages();
  const isInsufficientBalance =
    purchase !== null && currentBalance < shopPrices[purchase.item];

  return (
    <Dialog.Root
      open={purchase !== null}
      onOpenChange={(open) => {
        if (!open && !purchasePending) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-foreground/80" />
        <Dialog.Content
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            if (triggerRef.current?.isConnected) {
              triggerRef.current.focus();
            } else {
              catalogRef.current?.focus();
            }
          }}
          className="fixed inset-0 z-50 m-auto flex h-fit max-h-[90dvh] w-[calc(100%-2rem)] max-w-md flex-col gap-content overflow-y-auto rounded-panel border border-border bg-background p-content shadow-floating focus:outline-none"
        >
          <Dialog.Title className="text-title font-bold">
            {isInsufficientBalance
              ? factoryShop.insufficientTitle
              : purchase && factoryShop.confirmTitle(purchase.label)}
          </Dialog.Title>
          <Dialog.Description className="text-label text-muted">
            {purchase &&
              (isInsufficientBalance ? (
                <>
                  {factoryShop.insufficientPrice(
                    purchase.label,
                    shopPrices[purchase.item],
                  )}
                  <span className="block">
                    {factoryShop.insufficientShortfall(
                      shopPrices[purchase.item] - currentBalance,
                    )}
                  </span>
                </>
              ) : (
                <>
                  {factoryShop.confirmDescription(
                    purchase.label,
                    shopPrices[purchase.item],
                  )}
                  <span className="block">
                    {factoryShop.remainingBalance(
                      currentBalance - shopPrices[purchase.item],
                    )}
                  </span>
                </>
              ))}
          </Dialog.Description>
          {purchaseError && (
            <p role="alert" className="text-label text-destructive">
              {purchaseError}
            </p>
          )}
          <div className="flex flex-wrap justify-end gap-control">
            <Dialog.Close asChild>
              <Button type="button" variant="ghost" disabled={purchasePending}>
                {isInsufficientBalance ? factoryShop.close : factoryShop.cancel}
              </Button>
            </Dialog.Close>
            {isInsufficientBalance ? (
              <Button
                type="button"
                disabled={purchasePending}
                onClick={onCollectLeaves}
              >
                {factoryShop.collectLeaves}
              </Button>
            ) : (
              <Button
                type="button"
                variant="ghost"
                className={purchaseButtonClassName}
                disabled={purchasePending}
                onClick={onConfirm}
              >
                {purchasePending ? factoryShop.buying : factoryShop.buy}
              </Button>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
