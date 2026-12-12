"use client";

import type { FC, RefObject } from "react";
import { Button } from "@/components/ui/button";
import {
  accessoryGroupKeys,
  shopCategories,
  shopPrices,
  type ShopItem,
} from "@/consts/shop";
import {
  PixelAvatar,
  PixelAvatarArtwork,
} from "@/components/avatar/pixel-avatar";
import { NightSauce } from "../../_components/night-sauce";
import type { useStudentAppearance } from "../../_components/student-appearance";
import type { composeAvatarAccessory } from "@/lib/avatar/compose";
import { getMessages } from "@/lib/i18n/messages";
import type { getAccessoryGroup, getShopCategory } from "@/lib/shop/category";
import type { AvatarConfiguration } from "@/types/avatar";
import { FactoryShopTile } from "./factory-shop-tile";

// Leave room for the button press offset without triggering scroll overflow.
const catalogGridClassName =
  "grid grid-cols-2 gap-content pb-px min-[36rem]:grid-cols-3 min-[64rem]:grid-cols-4";

export const FactoryShopCatalog: FC<{
  catalogRef: RefObject<HTMLElement | null>;
  darkPurchaseRef: RefObject<HTMLButtonElement | null>;
  highlightDark: boolean;
  category: ReturnType<typeof getShopCategory>;
  accessoryGroup: ReturnType<typeof getAccessoryGroup>;
  selectCategory: (key: "category" | "subcategory", value: string) => void;
  ownedItems: string[];
  purchasePending: boolean;
  catalogGroups: {
    key: string;
    items: {
      key: string;
      label: string;
      ariaLabel?: string;
      preview:
        | AvatarConfiguration
        | ReturnType<typeof composeAvatarAccessory>
        | null;
      isEquipped: boolean;
      select: () => void;
    }[];
  }[];
  openPurchase: (
    item: ShopItem,
    label: string,
    select: () => void,
    trigger: HTMLButtonElement,
  ) => void;
  appearance: ReturnType<typeof useStudentAppearance>["appearance"];
  toggleAppearance: ReturnType<typeof useStudentAppearance>["toggleAppearance"];
}> = ({
  catalogRef,
  darkPurchaseRef,
  highlightDark,
  category,
  accessoryGroup,
  selectCategory,
  ownedItems,
  purchasePending,
  catalogGroups,
  openPurchase,
  appearance,
  toggleAppearance,
}) => {
  const messages = getMessages();
  return (
    <section
      ref={catalogRef}
      tabIndex={-1}
      aria-label={messages.factoryShop.catalogHeading}
      className="flex min-w-0 flex-col gap-content focus:outline-none content:min-h-0"
    >
      <span role="status" className="sr-only">
        {highlightDark && !ownedItems.includes("dark")
          ? messages.factoryShop.buyItem(
              messages.factoryShop.darkMode,
              shopPrices.dark,
            )
          : ""}
      </span>
      <div className="sticky top-0 z-10 flex shrink-0 flex-col gap-2 bg-background-subtle">
        <div
          role="group"
          aria-label={messages.factoryShop.categoryLabel}
          className="flex w-full flex-nowrap gap-2 overflow-x-auto rounded-control bg-neutral-soft p-1"
        >
          {shopCategories.map((categoryKey) => (
            <Button
              key={categoryKey}
              type="button"
              variant={category === categoryKey ? "default" : "ghost"}
              className={
                category === categoryKey ? undefined : "hover:bg-background"
              }
              aria-pressed={category === categoryKey}
              onClick={() => selectCategory("category", categoryKey)}
            >
              {messages.factoryShop.categories[categoryKey]}
            </Button>
          ))}
        </div>
        {category === "accessories" && (
          <div
            role="group"
            aria-label={messages.factoryShop.accessoryCategoryLabel}
            className="flex w-full flex-wrap gap-2 rounded-control bg-neutral-soft p-1"
          >
            {accessoryGroupKeys.map((group) => (
              <Button
                key={group}
                type="button"
                variant={accessoryGroup === group ? "default" : "ghost"}
                className={`!px-3 !py-1 ${
                  accessoryGroup === group ? "" : "hover:bg-background"
                }`}
                aria-pressed={accessoryGroup === group}
                onClick={() => selectCategory("subcategory", group)}
              >
                {messages.factoryShop.accessoryGroups[group]}
              </Button>
            ))}
          </div>
        )}
      </div>
      <div
        role="region"
        aria-label={messages.factoryShop.catalogHeading}
        tabIndex={0}
        className={`flex flex-col gap-content focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary content:min-h-0 content:overflow-y-auto content:overscroll-contain ${
          category === "sauces" ? "p-1" : ""
        }`}
      >
        {category === "sauces" && (
          <div className={catalogGridClassName}>
            <Button
              type="button"
              variant="ghost"
              aria-label={messages.factoryShop.noSauce}
              aria-pressed={appearance === "default"}
              disabled={purchasePending}
              onClick={() => toggleAppearance("default")}
              className={`h-auto w-full flex-col gap-1 whitespace-normal rounded-tile border p-2 ${
                appearance === "default"
                  ? "border-primary bg-secondary text-secondary-foreground hover:bg-secondary hover:text-secondary-foreground"
                  : "border-border bg-background text-foreground"
              }`}
            >
              <span className="block aspect-2/1 w-full" aria-hidden />
              <span className="mt-auto text-caption font-medium">
                {messages.factoryShop.none}
              </span>
            </Button>
            <div className="relative flex min-w-0">
              {highlightDark && !ownedItems.includes("dark") && (
                <div
                  aria-hidden="true"
                  className="shop-highlight-border pointer-events-none absolute -inset-1 z-10 rounded-panel"
                />
              )}
              <FactoryShopTile
                label={messages.factoryShop.darkMode}
                ariaLabel={messages.factoryShop.darkMode}
                isEquipped={appearance === "dark"}
                disabled={purchasePending}
                purchaseTargetRef={darkPurchaseRef}
                onSelect={() => toggleAppearance("dark")}
                sale={{
                  item: "dark",
                  isOwned: ownedItems.includes("dark"),
                  onPurchase: (trigger) =>
                    openPurchase(
                      "dark",
                      messages.factoryShop.darkMode,
                      () => toggleAppearance("dark"),
                      trigger,
                    ),
                }}
                artwork={
                  <span className="flex aspect-2/1 w-full items-center justify-center">
                    <NightSauce className="block size-auto h-full max-w-full" />
                  </span>
                }
              />
            </div>
          </div>
        )}
        {catalogGroups.map((group) => (
          <div key={group.key} className="flex flex-col gap-control">
            <div className={catalogGridClassName}>
              {group.items.map((item) => {
                const shopItem =
                  category === "body" && item.key === "pizza"
                    ? "pizza"
                    : category === "accessories" &&
                        (item.key === "earrings" || item.key === "mustache")
                      ? item.key
                      : null;
                return (
                  <FactoryShopTile
                    key={item.key}
                    label={item.label}
                    ariaLabel={
                      item.ariaLabel !== undefined
                        ? item.ariaLabel
                        : category === "accessories" && item.isEquipped
                          ? messages.factoryShop.removeItem(item.label)
                          : messages.factoryShop.selectItem(item.label)
                    }
                    isEquipped={item.isEquipped}
                    disabled={purchasePending}
                    onSelect={item.select}
                    sale={
                      shopItem
                        ? {
                            item: shopItem,
                            isOwned: ownedItems.includes(shopItem),
                            onPurchase: (trigger) =>
                              openPurchase(
                                shopItem,
                                item.label,
                                item.select,
                                trigger,
                              ),
                          }
                        : undefined
                    }
                    artwork={
                      item.preview === null ? (
                        <span className="block aspect-2/1 w-full" aria-hidden />
                      ) : "layers" in item.preview ? (
                        <span className="flex aspect-2/1 w-full items-center justify-center">
                          <PixelAvatarArtwork
                            artwork={item.preview}
                            viewBox={{ x: 0, y: 11, width: 32, height: 16 }}
                            className="block size-full"
                          />
                        </span>
                      ) : (
                        <span className="flex aspect-square min-h-0 w-full items-center justify-center">
                          <PixelAvatar
                            configuration={item.preview}
                            viewBox={
                              item.preview.body === "pizza"
                                ? { x: 0, y: 6, width: 32, height: 32 }
                                : { x: 0, y: 2, width: 32, height: 36 }
                            }
                            className="block size-full"
                          />
                        </span>
                      )
                    }
                  />
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};
