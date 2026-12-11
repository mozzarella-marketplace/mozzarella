import { accessoryGroupKeys, shopCategories } from "@/consts/shop";

export const getShopCategory = (category: string | null) =>
  shopCategories.find((option) => option === category) ?? "body";

export const getAccessoryGroup = (group: string | null) =>
  accessoryGroupKeys.find((option) => option === group) ?? "eyewear";
