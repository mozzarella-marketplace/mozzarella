import assert from "node:assert/strict";
import test from "node:test";
import { z } from "zod";
import { logger } from "@/lib/logging/logger";
import { readLocalStorage, writeLocalStorage } from "./local-storage";

const sortSchema = z.enum(["default", "ascending"]);

const createStorage = (): Storage => {
  const values = new Map<string, string>();
  return {
    get length() {
      return values.size;
    },
    clear: () => values.clear(),
    getItem: (key) => values.get(key) ?? null,
    key: (index) => [...values.keys()][index] ?? null,
    removeItem: (key) => void values.delete(key),
    setItem: (key, value) => void values.set(key, value),
  };
};

test("stores and restores a validated value without writing the fallback", () => {
  const storage = createStorage();
  assert.equal(
    readLocalStorage(storage, "sort", sortSchema, "default"),
    "default",
  );
  assert.equal(storage.length, 0);

  writeLocalStorage(storage, "sort", "ascending");
  assert.equal(
    readLocalStorage(storage, "sort", sortSchema, "default"),
    "ascending",
  );
});

test("invalid and malformed values use the fallback without overwriting storage", (context) => {
  const storage = createStorage();
  const warning = context.mock.method(logger, "warn", () => {});
  const error = context.mock.method(logger, "error", () => {});

  storage.setItem("sort", '"unknown"');
  assert.equal(
    readLocalStorage(storage, "sort", sortSchema, "default"),
    "default",
  );
  assert.equal(storage.getItem("sort"), '"unknown"');
  assert.equal(warning.mock.callCount(), 1);

  storage.setItem("sort", "{");
  assert.equal(
    readLocalStorage(storage, "sort", sortSchema, "default"),
    "default",
  );
  assert.equal(storage.getItem("sort"), "{");
  assert.equal(error.mock.callCount(), 1);
});

test("reports storage failures and keeps the fallback", (context) => {
  const storage = createStorage();
  const error = context.mock.method(logger, "error", () => {});
  context.mock.method(storage, "getItem", () => {
    throw new Error("blocked");
  });
  context.mock.method(storage, "setItem", () => {
    throw new Error("blocked");
  });

  assert.equal(
    readLocalStorage(storage, "sort", sortSchema, "default"),
    "default",
  );
  writeLocalStorage(storage, "sort", "ascending");
  assert.equal(error.mock.callCount(), 2);
});

test("reports values that cannot be serialized", (context) => {
  const storage = createStorage();
  const error = context.mock.method(logger, "error", () => {});

  writeLocalStorage(storage, "value", undefined);
  assert.equal(storage.length, 0);
  assert.equal(error.mock.callCount(), 1);
});
