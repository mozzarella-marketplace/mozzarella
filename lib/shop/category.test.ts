import assert from "node:assert/strict";
import test from "node:test";
import { accessoryGroupKeys, shopCategories } from "@/consts/shop";
import { getAccessoryGroup, getShopCategory } from "./category";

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
