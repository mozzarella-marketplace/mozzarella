"use client";

import { useEffect, useRef, useState, type FC } from "react";
import { useRouter } from "next/navigation";
import { Leaf, Store } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PixelAvatar, PixelAvatarArtwork } from "@/components/pixel-avatar";
import { useStudentAppearance } from "@/components/student-appearance";
import { toggleAvatarAccessory } from "@/lib/avatar/accessories";
import { composeAvatarAccessory } from "@/lib/avatar/compose";
import { avatarOptions } from "@/lib/avatar/options";
import { getMessages } from "@/lib/i18n/messages";
import { createUserStoryAutosave } from "@/lib/user-story/autosave";
import type { AvatarConfiguration } from "@/types/avatar";

type ShopCategory = keyof typeof avatarOptions | "sauces";
type Accessory = (typeof avatarOptions.accessories)[number];

const categoryKeys: ShopCategory[] = [
  "body",
  "eyes",
  "mouth",
  "accessories",
  "sauces",
];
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
} as const satisfies Record<Accessory, "eyewear" | "ears">;

const NightSauce: FC<{ className: string }> = ({ className }) => (
  <svg
    viewBox="0 0 32 32"
    shapeRendering="crispEdges"
    className={className}
    aria-hidden="true"
    focusable="false"
  >
    <rect x="10" y="2" width="12" height="5" fill="#625574" />
    <rect x="11" y="3" width="10" height="2" fill="#efc76c" />
    <rect x="12" y="7" width="8" height="3" fill="#9da2d2" />
    <rect x="9" y="9" width="14" height="2" fill="#9da2d2" />
    <rect x="7" y="11" width="18" height="16" fill="#9da2d2" />
    <rect x="9" y="27" width="14" height="2" fill="#9da2d2" />
    <rect x="10" y="11" width="12" height="2" fill="#34315f" />
    <rect x="9" y="13" width="14" height="13" fill="#34315f" />
    <rect x="10" y="26" width="12" height="1" fill="#252342" />
    <rect x="10" y="14" width="1" height="8" fill="#7d83bc" />
    <rect x="14" y="15" width="3" height="1" fill="#fff1cc" />
    <rect x="13" y="16" width="2" height="4" fill="#fff1cc" />
    <rect x="14" y="20" width="4" height="1" fill="#fff1cc" />
    <rect x="17" y="19" width="2" height="1" fill="#fff1cc" />
    <rect x="19" y="14" width="1" height="1" fill="#efc76c" />
    <rect x="20" y="17" width="1" height="1" fill="#efc76c" />
    <rect x="12" y="23" width="1" height="1" fill="#efc76c" />
  </svg>
);

export const FactoryShop: FC<{
  initialConfiguration: AvatarConfiguration;
  balance: number;
}> = ({ initialConfiguration, balance }) => {
  const router = useRouter();
  const messages = getMessages();
  const { appearance, toggleAppearance } = useStudentAppearance();
  const [configuration, setConfiguration] = useState(initialConfiguration);
  const configurationRef = useRef(initialConfiguration);
  const initialConfigurationJson = useRef(JSON.stringify(initialConfiguration));
  const [category, setCategory] = useState<ShopCategory>("body");
  const [hasSaveError, setHasSaveError] = useState(false);
  const saveController = useRef<ReturnType<
    typeof createUserStoryAutosave
  > | null>(null);

  useEffect(() => {
    const controller = createUserStoryAutosave({
      initialContent: initialConfigurationJson.current,
      delay: 0,
      onStatusChange: (status) => setHasSaveError(status === "error"),
      save: async (content) => {
        const response = await fetch("/api/student/avatar", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: content,
          keepalive: true,
        });

        if (!response.ok) {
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
  }, [router]);

  const saveConfiguration = (next: AvatarConfiguration) => {
    configurationRef.current = next;
    setConfiguration(next);
    saveController.current?.update(JSON.stringify(next));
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
        ? (["eyewear", "ears"] as const).map((group) => ({
            key: group,
            label: messages.factoryShop.accessoryGroups[group],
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
        : [{ key: category, label: null, items: catalogItems[category] }];

  return (
    <section className="mx-auto flex w-full max-w-content grow flex-col gap-section px-page-inline py-section">
      <header className="flex flex-col gap-content rounded-panel border border-border bg-background bg-linear-to-br from-primary/15 from-[-10%] via-background to-primary/15 to-[110%] p-content shadow-panel content:flex-row content:items-center content:justify-between content:gap-section content:px-section rtl:bg-linear-to-bl">
        <div className="flex min-w-0 items-start gap-control">
          <span
            aria-hidden="true"
            className="flex size-18 shrink-0 items-center justify-center rounded-tile bg-secondary text-secondary-foreground"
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
              {messages.townSquare.basilLeaves(balance)}
            </bdi>
          </div>
        </div>
      </header>

      <div className="grid w-full gap-section content:grid-cols-[minmax(0,18rem)_minmax(0,1fr)]">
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
            {appearance === "dark" && (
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
              <p className="text-label text-destructive">
                {messages.factoryShop.status.error}
              </p>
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
          aria-label={messages.factoryShop.catalogHeading}
          className="flex min-w-0 flex-col gap-content"
        >
          <div
            role="group"
            aria-label={messages.factoryShop.categoryLabel}
            className="flex w-full flex-nowrap gap-2 overflow-x-auto rounded-control bg-neutral-soft p-1"
          >
            {categoryKeys.map((categoryKey) => (
              <Button
                key={categoryKey}
                type="button"
                variant={category === categoryKey ? "default" : "ghost"}
                className={
                  category === categoryKey ? undefined : "hover:bg-background"
                }
                aria-pressed={category === categoryKey}
                onClick={() => setCategory(categoryKey)}
              >
                {messages.factoryShop.categories[categoryKey]}
              </Button>
            ))}
          </div>
          {category === "sauces" && (
            <div className="grid grid-cols-2 gap-content min-[36rem]:grid-cols-3 min-[64rem]:grid-cols-4">
              <Button
                type="button"
                variant="ghost"
                aria-label={messages.factoryShop.noSauce}
                aria-pressed={appearance === "default"}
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
              <Button
                type="button"
                variant="ghost"
                aria-pressed={appearance === "dark"}
                onClick={() => toggleAppearance("dark")}
                className={`h-auto w-full flex-col gap-1 whitespace-normal rounded-tile border p-2 ${
                  appearance === "dark"
                    ? "border-primary bg-secondary text-secondary-foreground hover:bg-secondary hover:text-secondary-foreground"
                    : "border-border bg-background text-foreground"
                }`}
              >
                <span className="flex aspect-2/1 w-full items-center justify-center">
                  <NightSauce className="block size-auto h-full max-w-full" />
                </span>
                <span className="mt-auto text-caption font-medium">
                  {messages.factoryShop.darkMode}
                </span>
              </Button>
            </div>
          )}
          {catalogGroups.map((group) => (
            <div key={group.key} className="flex flex-col gap-control">
              {group.label && (
                <h3 className="text-title font-semibold">{group.label}</h3>
              )}
              <div className="grid grid-cols-2 gap-content min-[36rem]:grid-cols-3 min-[64rem]:grid-cols-4">
                {group.items.map((item) => (
                  <Button
                    key={item.key}
                    type="button"
                    variant="ghost"
                    aria-label={
                      "ariaLabel" in item
                        ? item.ariaLabel
                        : category === "accessories" && item.isEquipped
                          ? messages.factoryShop.removeItem(item.label)
                          : messages.factoryShop.selectItem(item.label)
                    }
                    aria-pressed={item.isEquipped}
                    onClick={item.select}
                    className={`h-auto w-full flex-col gap-1 whitespace-normal rounded-tile border p-2 ${
                      item.isEquipped
                        ? "border-primary bg-secondary text-secondary-foreground hover:bg-secondary hover:text-secondary-foreground"
                        : "border-border bg-background text-foreground"
                    }`}
                  >
                    {item.preview === null ? (
                      <span className="block aspect-2/1 w-full" aria-hidden />
                    ) : "layers" in item.preview ? (
                      <PixelAvatarArtwork
                        artwork={item.preview}
                        viewBox={{ x: 0, y: 11, width: 32, height: 16 }}
                        className="block size-auto w-full"
                      />
                    ) : (
                      <PixelAvatar
                        configuration={item.preview}
                        className="block size-auto w-full"
                      />
                    )}
                    <span className="mt-auto text-caption font-medium">
                      {item.label}
                    </span>
                  </Button>
                ))}
              </div>
            </div>
          ))}
        </section>
      </div>
    </section>
  );
};
