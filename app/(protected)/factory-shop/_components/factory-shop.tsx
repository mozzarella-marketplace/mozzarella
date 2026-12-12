"use client";

import { useEffect, useRef, useState, type FC } from "react";
import { useRouter } from "next/navigation";
import { shopPrices, type ShopItem } from "@/consts/shop";
import { apiRoutes, routes } from "@/consts/routes";
import { useStudentAppearance } from "../../_components/student-appearance";
import { toggleAvatarAccessory } from "@/lib/avatar/accessories";
import { composeAvatarAccessory } from "@/lib/avatar/compose";
import { avatarOptions } from "@/lib/avatar/options";
import { getMessages } from "@/lib/i18n/messages";
import { getRequestErrorMessage } from "@/lib/auth/request-error";
import { createUserStoryAutosave } from "@/lib/user-story/autosave";
import type { AvatarConfiguration } from "@/types/avatar";
import { FactoryShopPurchaseDialog } from "./factory-shop-purchase-dialog";
import { useFactoryShopNavigation } from "./use-factory-shop-navigation";
import { FactoryShopHeader } from "./factory-shop-header";
import { FactoryShopPreview } from "./factory-shop-preview";
import { FactoryShopCatalog } from "./factory-shop-catalog";

type Accessory = (typeof avatarOptions.accessories)[number];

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

export const FactoryShop: FC<{
  initialConfiguration: AvatarConfiguration;
  balance: number;
  initialOwnedItems: string[];
}> = ({ initialConfiguration, balance, initialOwnedItems }) => {
  const router = useRouter();
  const {
    category,
    accessoryGroup,
    highlightDark,
    catalogRef,
    darkPurchaseRef,
    selectCategory,
  } = useFactoryShopNavigation();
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
  const purchaseTriggerRef = useRef<HTMLButtonElement | null>(null);
  const saveController = useRef<ReturnType<
    typeof createUserStoryAutosave
  > | null>(null);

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
        const response = await fetch(apiRoutes.student.avatar, {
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
      const response = await fetch(apiRoutes.student.shop, {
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
      <FactoryShopHeader currentBalance={currentBalance} />

      <div className="grid w-full gap-section content:min-h-0 content:flex-1 content:grid-cols-[minmax(0,18rem)_minmax(0,1fr)]">
        <FactoryShopPreview
          configuration={configuration}
          avatarLabel={avatarLabel}
          resolvedAppearance={resolvedAppearance}
          hasSaveError={hasSaveError}
          saveError={saveError}
          onRetry={() => saveController.current?.retry()}
        />

        <FactoryShopCatalog
          catalogRef={catalogRef}
          darkPurchaseRef={darkPurchaseRef}
          highlightDark={highlightDark}
          category={category}
          accessoryGroup={accessoryGroup}
          selectCategory={selectCategory}
          ownedItems={ownedItems}
          purchasePending={purchasePending}
          catalogGroups={catalogGroups}
          openPurchase={openPurchase}
          appearance={appearance}
          toggleAppearance={toggleAppearance}
        />
      </div>
      <FactoryShopPurchaseDialog
        purchase={purchase}
        purchasePending={purchasePending}
        purchaseError={purchaseError}
        currentBalance={currentBalance}
        triggerRef={purchaseTriggerRef}
        catalogRef={catalogRef}
        onClose={() => setPurchase(null)}
        onConfirm={() => void confirmPurchase()}
        onCollectLeaves={() => router.push(routes.townSquare)}
      />
    </section>
  );
};
