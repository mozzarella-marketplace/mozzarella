import assert from "node:assert/strict";
import test from "node:test";
import { getCustomerSource } from "./customer-source";

test("customer origin accepts only a single home-office value", () => {
  assert.equal(getCustomerSource("home-office"), "home-office");
  assert.equal(getCustomerSource(["home-office"]), "home-office");
  assert.equal(getCustomerSource(undefined), undefined);
  assert.equal(getCustomerSource("other"), undefined);
  assert.equal(getCustomerSource(["home-office", "other"]), undefined);
});
