import assert from "node:assert/strict";
import test from "node:test";
import { createAppearanceUpdateHandler } from "./update-handler";
import {
  requiresDarkModePurchase,
  resolveAppearance,
  type Appearance,
} from "./appearance";

const request = (body: unknown) =>
  new Request("https://mozzarella.test/api/student/appearance", {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });

test("appearance updates are validated and saved for the authenticated student", async () => {
  const saved: { id: string; appearance: Appearance }[] = [];
  const handle = createAppearanceUpdateHandler({
    isSameOriginRequest: () => true,
    requireAuth: async () => ({ id: "student-1" }),
    getAuthFailureStatus: () => null,
    saveAppearance: async (id, appearance) => {
      saved.push({ id, appearance });
      return true;
    },
    logError: () => {
      throw new Error("unexpected log");
    },
  });

  for (const appearance of ["dark", "default", "system"]) {
    const response = await handle(request({ appearance }));
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("cache-control"), "no-store");
    assert.deepEqual(await response.json(), { appearance });
  }
  for (const body of [
    { appearance: true },
    { appearance: "unknown" },
    {},
    { appearance: "dark", userId: "other" },
  ]) {
    assert.equal((await handle(request(body))).status, 400);
  }
  assert.deepEqual(saved, [
    { id: "student-1", appearance: "dark" },
    { id: "student-1", appearance: "default" },
    { id: "student-1", appearance: "system" },
  ]);
});

test("appearance updates reject cross-origin requests and report failures safely", async () => {
  const logged: string[] = [];
  const dependencies = {
    isSameOriginRequest: () => false,
    requireAuth: async (): Promise<{ id: string }> => {
      throw new Error("not called");
    },
    getAuthFailureStatus: () => null,
    saveAppearance: async () => {
      throw new Error("not called");
    },
    logError: (message: string) => logged.push(message),
  };
  assert.equal(
    (
      await createAppearanceUpdateHandler(dependencies)(
        request({ appearance: "dark" }),
      )
    ).status,
    403,
  );
  const handle = createAppearanceUpdateHandler({
    ...dependencies,
    isSameOriginRequest: () => true,
    requireAuth: async () => ({ id: "student-1" }),
    saveAppearance: async () => {
      throw new Error("database credentials");
    },
  });

  const response = await handle(request({ appearance: "dark" }));
  assert.equal(response.status, 500);
  assert.deepEqual(logged, ["Student appearance update failed"]);
  assert.doesNotMatch(JSON.stringify(await response.json()), /credentials/);
});

test("rejects dark and system modes when dark mode is not owned", async () => {
  const handle = createAppearanceUpdateHandler({
    isSameOriginRequest: () => true,
    requireAuth: async () => ({ id: "student-1" }),
    getAuthFailureStatus: () => null,
    saveAppearance: async (_id, appearance) =>
      !requiresDarkModePurchase(appearance),
    logError: () => {
      throw new Error("unexpected log");
    },
  });
  assert.equal((await handle(request({ appearance: "dark" }))).status, 403);
  assert.equal((await handle(request({ appearance: "system" }))).status, 403);
  assert.equal((await handle(request({ appearance: "default" }))).status, 200);
});

test("system appearance follows the system while explicit choices remain fixed", () => {
  assert.equal(resolveAppearance("system", true), "dark");
  assert.equal(resolveAppearance("system", false), "default");
  assert.equal(resolveAppearance("default", true), "default");
  assert.equal(resolveAppearance("dark", false), "dark");
});
