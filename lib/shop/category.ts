import { accessoryGroupKeys, shopCategories } from "@/consts/shop";

export const getShopCategory = (category: string | null) =>
  shopCategories.find((option) => option === category) ?? "body";

export const getAccessoryGroup = (group: string | null) =>
  accessoryGroupKeys.find((option) => option === group) ?? "eyewear";

export const normalizeShopSearchParams = (
  searchParams: URLSearchParams,
  category: ReturnType<typeof getShopCategory>,
  accessoryGroup: ReturnType<typeof getAccessoryGroup>,
) => {
  const normalized = new URLSearchParams(searchParams);
  normalized.set("category", category);
  if (category === "accessories") {
    normalized.set("subcategory", accessoryGroup);
  } else {
    normalized.delete("subcategory");
  }
  return normalized;
};
