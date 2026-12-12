"use client";

import type { FC } from "react";
import { Leaf, Store } from "lucide-react";
import { getMessages } from "@/lib/i18n/messages";

export const FactoryShopHeader: FC<{ currentBalance: number }> = ({
  currentBalance,
}) => {
  const messages = getMessages();
  return (
    <header className="flex shrink-0 flex-col gap-content rounded-panel border border-border bg-background bg-linear-to-br from-primary/15 from-[-10%] via-background to-primary/15 to-[110%] p-content shadow-panel content:flex-row content:items-center content:justify-between content:gap-section content:px-section rtl:bg-linear-to-bl">
      <div className="flex min-w-0 items-start gap-control">
        <span
          aria-hidden="true"
          className="relative flex size-18 shrink-0 items-center justify-center rounded-tile bg-secondary text-secondary-foreground shadow-panel"
        >
          <Store className="size-9" />
        </span>
        <div className="flex min-w-0 flex-col gap-2">
          <h1 className="text-page-heading font-extrabold">
            {messages.navigation.factoryShop}
          </h1>
          <p className="max-w-prose text-muted">
            {messages.factoryShop.description}
          </p>
        </div>
      </div>
      <div className="inline-flex max-w-full items-center gap-control self-start rounded-tile border border-success/50 bg-success-soft p-control text-success-foreground content:self-center">
        <span aria-hidden="true" className="relative block size-10 shrink-0">
          <span className="absolute inset-x-2 top-1 z-10 h-1.5 rounded-control bg-success-foreground" />
          <span className="absolute inset-x-1 top-2 bottom-0 flex items-center justify-center rounded-control border-2 border-success-foreground bg-background/70">
            <Leaf className="size-5 fill-current" />
          </span>
        </span>
        <div className="flex min-w-0 flex-col">
          <span className="text-caption font-medium">
            {messages.factoryShop.balanceLabel}
          </span>
          <bdi className="text-title font-bold break-words tabular-nums">
            {messages.townSquare.basilLeaves(currentBalance)}
          </bdi>
        </div>
      </div>
    </header>
  );
};
