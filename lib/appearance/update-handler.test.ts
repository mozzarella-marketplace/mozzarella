import assert from "node:assert/strict";
import test from "node:test";
import { createAppearanceUpdateHandler } from "./update-handler";
import type { Appearance } from "./appearance";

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
    requireStudentAuth: async () => ({ id: "student-1" }),
    getAuthFailureStatus: () => null,
    saveAppearance: async (id, appearance) => {
      saved.push({ id, appearance });
      return true;
    },
    logError: () => {
      throw new Error("unexpected log");
    },
  });

  for (const appearance of ["dark", "default"]) {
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
  ]);
});

test("appearance updates reject cross-origin requests and report failures safely", async () => {
  const logged: string[] = [];
  const dependencies = {
    isSameOriginRequest: () => false,
    requireStudentAuth: async (): Promise<{ id: string }> => {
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
    requireStudentAuth: async () => ({ id: "student-1" }),
    saveAppearance: async () => {
      throw new Error("database credentials");
    },
  });

  const response = await handle(request({ appearance: "dark" }));
  assert.equal(response.status, 500);
  assert.deepEqual(logged, ["Student appearance update failed"]);
  assert.doesNotMatch(JSON.stringify(await response.json()), /credentials/);
});

test("rejects dark mode when it is not owned", async () => {
  const handle = createAppearanceUpdateHandler({
    isSameOriginRequest: () => true,
    requireStudentAuth: async () => ({ id: "student-1" }),
    getAuthFailureStatus: () => null,
    saveAppearance: async () => false,
    logError: () => {
      throw new Error("unexpected log");
    },
  });
  assert.equal((await handle(request({ appearance: "dark" }))).status, 403);
});
