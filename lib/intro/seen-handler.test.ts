import assert from "node:assert/strict";
import test from "node:test";
import { createIntroSeenHandler } from "./seen-handler";

const request = () =>
  new Request("https://mozzarella.test/api/student/intro", { method: "POST" });

test("saves the intro for the authenticated user only", async () => {
  const saved: string[] = [];
  const handle = createIntroSeenHandler({
    isSameOriginRequest: () => true,
    requireAuth: async () => ({ id: "student-1" }),
    getAuthFailureStatus: () => null,
    saveSeen: async (id) => {
      saved.push(id);
    },
    logError: () => {
      throw new Error("unexpected log");
    },
  });

  const response = await handle(request());
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.deepEqual(saved, ["student-1"]);
});

test("rejects cross-origin and unauthenticated requests and reports save failures", async () => {
  const logged: string[] = [];
  const dependencies = {
    isSameOriginRequest: () => false,
    requireAuth: async (): Promise<{ id: string }> => {
      throw new Error("must not authenticate");
    },
    getAuthFailureStatus: () => 401,
    saveSeen: async () => {
      throw new Error("must not save");
    },
    logError: (message: string) => logged.push(message),
  };
  assert.equal(
    (await createIntroSeenHandler(dependencies)(request())).status,
    403,
  );
  assert.equal(
    (
      await createIntroSeenHandler({
        ...dependencies,
        isSameOriginRequest: () => true,
      })(request())
    ).status,
    401,
  );
  const response = await createIntroSeenHandler({
    ...dependencies,
    isSameOriginRequest: () => true,
    requireAuth: async () => ({ id: "student-1" }),
    getAuthFailureStatus: () => null,
    saveSeen: async () => {
      throw new Error("database credentials");
    },
  })(request());
  assert.equal(response.status, 500);
  assert.deepEqual(logged, ["Intro progress save failed"]);
  assert.doesNotMatch(JSON.stringify(await response.json()), /credentials/);
});
