import assert from "node:assert/strict";
import test from "node:test";
import { createPurchaseHandler } from "./purchase-handler";

const request = (body: unknown) =>
  new Request("https://mozzarella.test/api/student/shop", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });

test("purchases only valid items for the authenticated student", async () => {
  const calls: string[] = [];
  const handle = createPurchaseHandler({
    isSameOriginRequest: () => true,
    requireStudentAuth: async () => ({ id: "student-1" }),
    getAuthFailureStatus: () => null,
    purchase: async (id, item) => {
      calls.push(`${id}:${item}`);
      return item === "dark"
        ? { balance: 23, owned: false }
        : { balance: 100, owned: true };
    },
    logError: () => {
      throw new Error("unexpected log");
    },
  });
  const response = await handle(request({ item: "pizza" }));
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { balance: 100 });
  assert.equal((await handle(request({ item: "mustache" }))).status, 200);
  const insufficient = await handle(request({ item: "dark" }));
  assert.equal(insufficient.status, 409);
  assert.equal((await insufficient.json()).balance, 23);
  for (const body of [
    { item: "unknown" },
    { item: "pizza", price: 0 },
    { item: "pizza", userId: "other" },
  ]) {
    assert.equal((await handle(request(body))).status, 400);
  }
  assert.deepEqual(calls, [
    "student-1:pizza",
    "student-1:mustache",
    "student-1:dark",
  ]);
});

test("rejects cross-origin requests and reports purchase failures safely", async () => {
  const logged: string[] = [];
  const dependencies = {
    isSameOriginRequest: () => false,
    requireStudentAuth: async () => ({ id: "student-1" }),
    getAuthFailureStatus: () => null,
    purchase: async () => {
      throw new Error("database credentials");
    },
    logError: (message: string) => logged.push(message),
  };
  assert.equal(
    (await createPurchaseHandler(dependencies)(request({ item: "pizza" })))
      .status,
    403,
  );
  const response = await createPurchaseHandler({
    ...dependencies,
    isSameOriginRequest: () => true,
  })(request({ item: "pizza" }));
  assert.equal(response.status, 500);
  assert.deepEqual(logged, ["Shop purchase failed"]);
  assert.doesNotMatch(JSON.stringify(await response.json()), /credentials/);
});
