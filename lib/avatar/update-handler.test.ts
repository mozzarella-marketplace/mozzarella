import assert from "node:assert/strict";
import test from "node:test";
import { defaultAvatarConfiguration } from "./defaults";
import {
  createAvatarConfigurationUpdateHandler,
  type AvatarConfigurationUpdateDependencies,
} from "./update-handler";
import type { AvatarConfiguration } from "@/types/avatar";

class FakeAuthError extends Error {
  constructor(public readonly status: number) {
    super("auth");
  }
}

const createDependencies = (
  overrides: Partial<AvatarConfigurationUpdateDependencies> = {},
) => {
  const calls = {
    saved: [] as { userId: string; configuration: AvatarConfiguration }[],
    logged: [] as string[],
  };
  const dependencies: AvatarConfigurationUpdateDependencies = {
    isSameOriginRequest: () => true,
    requireStudentAuth: async () => ({ id: "student-1" }),
    getAuthFailureStatus: (error) =>
      error instanceof FakeAuthError ? error.status : null,
    saveConfiguration: async (userId, configuration) => {
      calls.saved.push({ userId, configuration });
      return configuration;
    },
    logError: (message) => calls.logged.push(message),
    ...overrides,
  };

  return {
    calls,
    handle: createAvatarConfigurationUpdateHandler(dependencies),
  };
};

const request = (body: unknown = defaultAvatarConfiguration) =>
  new Request("https://mozzarella.test/api/student/avatar", {
    method: "PATCH",
    headers: {
      origin: "https://mozzarella.test",
      "content-type": "application/json",
    },
    body: JSON.stringify(body),
  });

test("saves a validated configuration only for the authenticated student", async () => {
  const configuration = {
    ...defaultAvatarConfiguration,
    body: "pizza",
    accessories: ["glasses", "headphones"],
  } satisfies AvatarConfiguration;
  const { calls, handle } = createDependencies();
  const response = await handle(request(configuration));

  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.deepEqual(await response.json(), { configuration });
  assert.deepEqual(calls.saved, [{ userId: "student-1", configuration }]);
});

test("rejects cross-origin requests before authenticating or saving", async () => {
  let authenticated = false;
  const { calls, handle } = createDependencies({
    isSameOriginRequest: () => false,
    requireStudentAuth: async () => {
      authenticated = true;
      return { id: "student-1" };
    },
  });

  const response = await handle(request());

  assert.equal(response.status, 403);
  assert.equal(authenticated, false);
  assert.deepEqual(calls.saved, []);
});

test("rejects configurations containing items the student does not own", async () => {
  const { handle } = createDependencies({
    saveConfiguration: async () => null,
  });
  assert.equal(
    (await handle(request({ ...defaultAvatarConfiguration, body: "pizza" })))
      .status,
    403,
  );
});

test("rejects malformed or unsupported configurations without saving", async () => {
  for (const configuration of [
    { ...defaultAvatarConfiguration, body: "unknown" },
    { ...defaultAvatarConfiguration, accessories: ["glasses", "glasses"] },
    { ...defaultAvatarConfiguration, accessories: ["headphones", "earrings"] },
    { ...defaultAvatarConfiguration, coins: 100 },
  ]) {
    const { calls, handle } = createDependencies();
    const response = await handle(request(configuration));

    assert.equal(response.status, 400);
    assert.deepEqual(calls.saved, []);
  }
});

test("preserves authentication errors and logs only a stable message on save failure", async () => {
  for (const status of [401, 503]) {
    const { calls, handle } = createDependencies({
      requireStudentAuth: async () => {
        throw new FakeAuthError(status);
      },
    });
    const response = await handle(request());

    assert.equal(response.status, status);
    assert.deepEqual(calls.saved, []);
    assert.deepEqual(calls.logged, []);
  }

  const { calls, handle } = createDependencies({
    saveConfiguration: async () => {
      throw new Error("database credentials must not be logged");
    },
  });
  const response = await handle(request());

  assert.equal(response.status, 500);
  assert.deepEqual(calls.logged, ["Student avatar update failed"]);
  assert.equal(
    JSON.stringify(await response.json()).includes("credentials"),
    false,
  );
});
