"use client";

import {
  useEffect,
  useRef,
  useState,
  type FC,
  type ReactNode,
  type RefObject,
} from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Leaf, Store } from "lucide-react";
import { Dialog } from "radix-ui";
import { Button } from "@/components/ui/button";
import {
  accessoryGroupKeys,
  shopCategories,
  shopPrices,
  type ShopItem,
} from "@/consts/shop";
import { PixelAvatar, PixelAvatarArtwork } from "@/components/pixel-avatar";
import { NightSauce } from "@/components/night-sauce";
import { useStudentAppearance } from "@/components/student-appearance";
import { toggleAvatarAccessory } from "@/lib/avatar/accessories";
import { composeAvatarAccessory } from "@/lib/avatar/compose";
import { avatarOptions } from "@/lib/avatar/options";
import { getMessages } from "@/lib/i18n/messages";
import { getRequestErrorMessage } from "@/lib/auth/request-error";
import { createUserStoryAutosave } from "@/lib/user-story/autosave";
import { getAccessoryGroup, getShopCategory } from "@/lib/shop/category";
import type { AvatarConfiguration } from "@/types/avatar";

type Accessory = (typeof avatarOptions.accessories)[number];

const purchaseButtonClassName =
  "bg-success-foreground text-background hover:!bg-success-foreground/90 hover:!text-background";

// Leave room for the button press offset without triggering scroll overflow.
const catalogGridClassName =
  "grid grid-cols-2 gap-content pb-px min-[36rem]:grid-cols-3 min-[64rem]:grid-cols-4";

const bodyOrder: Record<AvatarConfiguration["body"], number> = {
  mozzarella: 0,
  tomato: 1,
  basil: 2,
  pizza: 3,
};
const accessoryGroups = {
  glasses: "eyewear",
  headphones: "ears",
  earrings: "ears",
  mustache: "facialHair",
} as const satisfies Record<
  Accessory,
  keyof ReturnType<typeof getMessages>["factoryShop"]["accessoryGroups"]
>;

const ShopTile: FC<{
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
          <span className="block w-full opacity-50 grayscale">{artwork}</span>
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

export const FactoryShop: FC<{
  initialConfiguration: AvatarConfiguration;
  balance: number;
  initialOwnedItems: string[];
}> = ({ initialConfiguration, balance, initialOwnedItems }) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const category = getShopCategory(searchParams.get("category"));
  const accessoryGroup = getAccessoryGroup(searchParams.get("subcategory"));
  const highlightDark =
    category === "sauces" && searchParams.get("highlight") === "dark";
  const messages = getMessages();
  const { appearance, resolvedAppearance, toggleAppearance } =
    useStudentAppearance();
  const [configuration, setConfiguration] = useState(initialConfiguration);
  const configurationRef = useRef(initialConfiguration);
  const initialConfigurationJson = useRef(JSON.stringify(initialConfiguration));
  const [hasSaveError, setHasSaveError] = useState(false);
  const [saveError, setSaveError] = useState<string>(
    messages.factoryShop.status.error,
  );
  const [currentBalance, setCurrentBalance] = useState(balance);
  const [ownedItems, setOwnedItems] = useState(initialOwnedItems);
  const [purchasePending, setPurchasePending] = useState(false);
  const purchasePendingRef = useRef(false);
  const [purchaseError, setPurchaseError] = useState<string | null>(null);
  const [purchase, setPurchase] = useState<{
    item: ShopItem;
    label: string;
    select: () => void;
  } | null>(null);
  const isInsufficientBalance =
    purchase !== null && currentBalance < shopPrices[purchase.item];
  const purchaseTriggerRef = useRef<HTMLButtonElement | null>(null);
  const catalogRef = useRef<HTMLElement | null>(null);
  const darkPurchaseRef = useRef<HTMLButtonElement | null>(null);
  const saveController = useRef<ReturnType<
    typeof createUserStoryAutosave
  > | null>(null);

  useEffect(() => {
    if (
      searchParams.get("category") === category &&
      (category !== "accessories" ||
        searchParams.get("subcategory") === accessoryGroup)
    )
      return;
    const url = new URL(window.location.href);
    url.searchParams.set("category", category);
    if (category === "accessories") {
      url.searchParams.set("subcategory", accessoryGroup);
    }
    window.history.replaceState(null, "", url);
  }, [category, accessoryGroup, searchParams]);

  useEffect(() => {
    if (!highlightDark) return;
    catalogRef.current?.focus({ preventScroll: true });
    darkPurchaseRef.current?.scrollIntoView({
      block: "center",
      inline: "nearest",
    });
    const timer = setTimeout(() => {
      const url = new URL(window.location.href);
      if (url.searchParams.get("highlight") === "dark") {
        url.searchParams.delete("highlight");
        window.history.replaceState(null, "", url);
      }
    }, 4000);
    return () => clearTimeout(timer);
  }, [highlightDark]);

  const selectCategory = (key: "category" | "subcategory", value: string) => {
    const url = new URL(window.location.href);
    url.searchParams.set(key, value);
    url.searchParams.delete("highlight");
    window.history.replaceState(null, "", url);
  };

  useEffect(() => {
    setCurrentBalance(balance);
  }, [balance]);

  useEffect(() => {
    setOwnedItems(initialOwnedItems);
  }, [initialOwnedItems]);

  useEffect(() => {
    const controller = createUserStoryAutosave({
      initialContent: initialConfigurationJson.current,
      delay: 0,
      onStatusChange: (status) => setHasSaveError(status === "error"),
      save: async (content) => {
        setSaveError(messages.factoryShop.status.error);
        const response = await fetch("/api/student/avatar", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: content,
          keepalive: true,
        });

        if (!response.ok) {
          setSaveError(
            getRequestErrorMessage(
              response.status,
              messages.factoryShop.status.error,
            ),
          );
          throw new Error("Student avatar save failed");
        }

        router.refresh();
      },
    });
    saveController.current = controller;

    return () => {
      saveController.current = null;
      controller.dispose();
    };
  }, [router, messages.factoryShop.status.error]);

  const saveConfiguration = (next: AvatarConfiguration) => {
    configurationRef.current = next;
    setConfiguration(next);
    saveController.current?.update(JSON.stringify(next));
  };

  const openPurchase = (
    item: ShopItem,
    label: string,
    select: () => void,
    trigger: HTMLButtonElement,
  ) => {
    purchaseTriggerRef.current = trigger;
    setPurchaseError(null);
    setPurchase({ item, label, select });
    if (currentBalance < shopPrices[item]) {
      router.refresh();
    }
  };

  const confirmPurchase = async () => {
    if (!purchase || purchasePendingRef.current) return;
    const { item, select } = purchase;
    setPurchaseError(null);
    purchasePendingRef.current = true;
    setPurchasePending(true);
    try {
      const response = await fetch("/api/student/shop", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ item }),
      });
      if (!response.ok && response.status !== 409) {
        setPurchaseError(
          getRequestErrorMessage(
            response.status,
            messages.factoryShop.purchaseFailed,
          ),
        );
        return;
      }
      const result: unknown = await response.json();
      if (
        typeof result !== "object" ||
        result === null ||
        !("balance" in result) ||
        typeof result.balance !== "number" ||
        !Number.isSafeInteger(result.balance) ||
        (response.status === 409 && result.balance >= shopPrices[item])
      ) {
        throw new Error("Invalid shop purchase response");
      }
      setCurrentBalance(result.balance);
      if (response.status === 409) {
        router.refresh();
        return;
      }
      setOwnedItems((current) => [...current, item]);
      select();
      setPurchase(null);
      router.refresh();
    } catch {
      setPurchaseError(messages.factoryShop.purchaseFailed);
    } finally {
      purchasePendingRef.current = false;
      setPurchasePending(false);
    }
  };

  const selectBody = (body: AvatarConfiguration["body"]) => {
    saveConfiguration({ ...configurationRef.current, body });
  };
  const selectEyes = (eyes: AvatarConfiguration["eyes"]) => {
    saveConfiguration({ ...configurationRef.current, eyes });
  };
  const selectMouth = (mouth: AvatarConfiguration["mouth"]) => {
    saveConfiguration({ ...configurationRef.current, mouth });
  };
  const toggleAccessory = (accessory: Accessory) => {
    saveConfiguration({
      ...configurationRef.current,
      accessories: toggleAvatarAccessory(
        configurationRef.current.accessories,
        accessory,
      ),
    });
  };

  const catalogItems = {
    body: [...avatarOptions.body]
      .sort((a, b) => bodyOrder[a] - bodyOrder[b])
      .map((body) => ({
        key: body,
        label: messages.factoryShop.items.body[body],
        preview: { ...configuration, body },
        isEquipped: configuration.body === body,
        select: () => selectBody(body),
      })),
    eyes: avatarOptions.eyes.map((eyes) => ({
      key: eyes,
      label: messages.factoryShop.items.eyes[eyes],
      preview: { ...configuration, eyes },
      isEquipped: configuration.eyes === eyes,
      select: () => selectEyes(eyes),
    })),
    mouth: avatarOptions.mouth.map((mouth) => ({
      key: mouth,
      label: messages.factoryShop.items.mouth[mouth],
      preview: { ...configuration, mouth },
      isEquipped: configuration.mouth === mouth,
      select: () => selectMouth(mouth),
    })),
    accessories: avatarOptions.accessories.map((accessory) => ({
      key: accessory,
      label: messages.factoryShop.items.accessories[accessory],
      preview: composeAvatarAccessory(accessory, configuration.body),
      isEquipped: configuration.accessories.includes(accessory),
      select: () => toggleAccessory(accessory),
    })),
  } as const;

  const equippedAccessories = configuration.accessories.map(
    (accessory) => messages.factoryShop.items.accessories[accessory],
  );
  const avatarLabel = messages.factoryShop.avatarSummary(
    messages.factoryShop.items.body[configuration.body],
    messages.factoryShop.items.eyes[configuration.eyes],
    messages.factoryShop.items.mouth[configuration.mouth],
    equippedAccessories,
  );
  const catalogGroups =
    category === "sauces"
      ? []
      : category === "accessories"
        ? [accessoryGroup].map((group) => ({
            key: group,
            items: [
              {
                key: "none",
                label: messages.factoryShop.none,
                ariaLabel: messages.factoryShop.noAccessoryInGroup(
                  messages.factoryShop.accessoryGroups[group],
                ),
                preview: null,
                isEquipped: !configuration.accessories.some(
                  (accessory) => accessoryGroups[accessory] === group,
                ),
                select: () => {
                  const current = configurationRef.current;
                  const accessories = current.accessories.filter(
                    (accessory) => accessoryGroups[accessory] !== group,
                  );
                  if (accessories.length !== current.accessories.length) {
                    saveConfiguration({ ...current, accessories });
                  }
                },
              },
              ...catalogItems.accessories.filter(
                (item) => accessoryGroups[item.key] === group,
              ),
            ],
          }))
        : [{ key: category, items: catalogItems[category] }];

  return (
    <section className="mx-auto flex w-full max-w-content grow flex-col gap-section px-page-inline py-section content:min-h-0">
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

      <div className="grid w-full gap-section content:min-h-0 content:flex-1 content:grid-cols-[minmax(0,18rem)_minmax(0,1fr)]">
        <section
          aria-labelledby="factory-shop-preview-heading"
          className="flex w-full max-w-60 flex-col items-center gap-control self-start justify-self-center rounded-panel border-4 border-primary/60 bg-secondary p-content pb-14 text-center shadow-panel content:max-w-72"
        >
          <h2
            id="factory-shop-preview-heading"
            className="text-title font-bold"
          >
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
                  {messages.factoryShop.activeSauce(
                    messages.factoryShop.darkMode,
                  )}
                </span>
                <NightSauce className="absolute end-0 bottom-3 h-auto w-12 content:bottom-6 content:w-16" />
              </>
            )}
          </div>
          {hasSaveError && (
            <div className="flex flex-col items-center gap-2" role="alert">
              <p className="text-label text-destructive">{saveError}</p>
              <Button
                type="button"
                variant="ghost"
                onClick={() => saveController.current?.retry()}
              >
                {messages.factoryShop.status.retry}
              </Button>
            </div>
          )}
        </section>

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
                  <ShopTile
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
                      <ShopTile
                        key={item.key}
                        label={item.label}
                        ariaLabel={
                          "ariaLabel" in item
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
                            <span
                              className="block aspect-2/1 w-full"
                              aria-hidden
                            />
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
      </div>
      <Dialog.Root
        open={purchase !== null}
        onOpenChange={(open) => {
          if (!open && !purchasePending) setPurchase(null);
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-foreground/80" />
          <Dialog.Content
            onCloseAutoFocus={(event) => {
              event.preventDefault();
              if (purchaseTriggerRef.current?.isConnected) {
                purchaseTriggerRef.current.focus();
              } else {
                catalogRef.current?.focus();
              }
            }}
            className="fixed inset-0 z-50 m-auto flex h-fit max-h-[90dvh] w-[calc(100%-2rem)] max-w-md flex-col gap-content overflow-y-auto rounded-panel border border-border bg-background p-content shadow-floating focus:outline-none"
          >
            <Dialog.Title className="text-title font-bold">
              {isInsufficientBalance
                ? messages.factoryShop.insufficientTitle
                : purchase && messages.factoryShop.confirmTitle(purchase.label)}
            </Dialog.Title>
            <Dialog.Description className="text-label text-muted">
              {purchase &&
                (isInsufficientBalance ? (
                  <>
                    {messages.factoryShop.insufficientPrice(
                      purchase.label,
                      shopPrices[purchase.item],
                    )}
                    <span className="block">
                      {messages.factoryShop.insufficientShortfall(
                        shopPrices[purchase.item] - currentBalance,
                      )}
                    </span>
                  </>
                ) : (
                  <>
                    {messages.factoryShop.confirmDescription(
                      purchase.label,
                      shopPrices[purchase.item],
                    )}
                    <span className="block">
                      {messages.factoryShop.remainingBalance(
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
                <Button
                  type="button"
                  variant="ghost"
                  disabled={purchasePending}
                >
                  {isInsufficientBalance
                    ? messages.factoryShop.close
                    : messages.factoryShop.cancel}
                </Button>
              </Dialog.Close>
              {isInsufficientBalance ? (
                <Button
                  type="button"
                  disabled={purchasePending}
                  onClick={() => router.push("/town-square")}
                >
                  {messages.factoryShop.collectLeaves}
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="ghost"
                  className={purchaseButtonClassName}
                  disabled={purchasePending}
                  onClick={() => void confirmPurchase()}
                >
                  {purchasePending
                    ? messages.factoryShop.buying
                    : messages.factoryShop.buy}
                </Button>
              )}
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </section>
  );
};
