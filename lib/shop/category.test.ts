import assert from "node:assert/strict";
import test from "node:test";
import { accessoryGroupKeys, shopCategories } from "@/consts/shop";
import {
  getAccessoryGroup,
  getShopCategory,
  normalizeShopSearchParams,
} from "./category";

test("shop categories restore valid selections and normalize missing or invalid values", () => {
  for (const category of shopCategories) {
    assert.equal(getShopCategory(category), category);
  }
  assert.equal(getShopCategory(null), "body");
  assert.equal(getShopCategory("unknown"), "body");
});

test("accessory groups restore valid selections and normalize missing or invalid values", () => {
  for (const group of accessoryGroupKeys) {
    assert.equal(getAccessoryGroup(group), group);
  }
  assert.equal(getAccessoryGroup(null), "eyewear");
  assert.equal(getAccessoryGroup("unknown"), "eyewear");
});

test("shop URLs only include accessory groups for accessories", () => {
  const params = new URLSearchParams(
    "category=sauces&subcategory=facialHair&highlight=dark",
  );
  assert.equal(
    normalizeShopSearchParams(params, "sauces", "facialHair").toString(),
    "category=sauces&highlight=dark",
  );
  assert.equal(
    normalizeShopSearchParams(params, "accessories", "facialHair").toString(),
    "category=accessories&subcategory=facialHair&highlight=dark",
  );
  assert.equal(
    normalizeShopSearchParams(
      new URLSearchParams("category=accessories&subcategory=invalid"),
      "accessories",
      getAccessoryGroup("invalid"),
    ).toString(),
    "category=accessories&subcategory=eyewear",
  );
});
