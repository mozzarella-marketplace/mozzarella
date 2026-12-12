import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { FactoryShopTile } from "@/app/(protected)/factory-shop/_components/factory-shop-tile";
import {
  PixelAvatar,
  PixelAvatarArtwork,
} from "@/components/avatar/pixel-avatar";
import { shopPrices } from "@/consts/shop";
import { composeAvatarAccessory } from "@/lib/avatar/compose";
import { defaultAvatarConfiguration } from "@/lib/avatar/defaults";
import { getMessages } from "@/lib/i18n/messages";

test("unbought previews preserve artwork without a parent filter and retain purchase controls", () => {
  for (const item of Object.keys(shopPrices) as (keyof typeof shopPrices)[]) {
    const artwork =
      item === "dark"
        ? createElement("svg", { "aria-hidden": true })
        : item === "pizza"
          ? createElement(PixelAvatar, {
              configuration: { ...defaultAvatarConfiguration, body: "pizza" },
            })
          : createElement(PixelAvatarArtwork, {
              artwork: composeAvatarAccessory(item, "mozzarella"),
            });
    const markup = renderToStaticMarkup(
      createElement(FactoryShopTile, {
        label: item,
        ariaLabel: item,
        artwork,
        isEquipped: false,
        disabled: false,
        onSelect: () => assert.fail("Unbought items cannot be selected"),
        sale: {
          item,
          isOwned: false,
          onPurchase: () => {},
        },
      }),
    );

    assert.ok(
      markup.includes(
        `<span class="block w-full">${renderToStaticMarkup(artwork)}</span>`,
      ),
    );
    assert.doesNotMatch(markup, /grayscale/);
    assert.ok(
      markup.includes(
        getMessages().factoryShop.buyItem(item, shopPrices[item]),
      ),
    );
    assert.doesNotMatch(markup, /aria-pressed/);
  }
});
