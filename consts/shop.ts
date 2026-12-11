export const shopPrices = {
  pizza: 512,
  earrings: 128,
  mustache: 64,
  dark: 1024,
} as const;

export type ShopItem = keyof typeof shopPrices;

export const shopCategories = [
  "body",
  "eyes",
  "mouth",
  "accessories",
  "sauces",
] as const;

export const accessoryGroupKeys = ["eyewear", "ears", "facialHair"] as const;
