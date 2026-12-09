import assert from "node:assert/strict";
import test from "node:test";
import { createSchoolManagementHandler } from "./management-handler";
import { ProvisioningError } from "./provisioning";

const requestId = "389ef648-9677-4c50-9bb6-e960e33fcd91";
const request = (body: object) =>
  new Request("https://mozzarella.test/api/admin/schools", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
const createFixture = () => {
  const calls: string[] = [];
  const dependencies = {
    isSameOriginRequest: () => true,
    requireAdminAuth: async () => {
      calls.push("authorize");
    },
    getAuthFailureStatus: (error: unknown) => (error === "denied" ? 403 : null),
    createSchool: async (id: string) => {
      calls.push(id);
      return { id, schoolCode: "B001" };
    },
    createTeacher: async (input: { requestId: string; schoolCode: string }) => {
      calls.push(input.requestId);
      return { id: input.requestId };
    },
    logError: (message: string) => {
      calls.push(message);
    },
  };
  return { calls, dependencies };
};

test("rejects non-admin and cross-origin calls before any provisioning work", async () => {
  const { dependencies, calls } = createFixture();
  const denied = createSchoolManagementHandler({
    ...dependencies,
    requireAdminAuth: async () => {
      throw "denied";
    },
  });
  assert.equal(
    (await denied(request({ kind: "school", requestId }))).status,
    403,
  );
  const crossOrigin = createSchoolManagementHandler({
    ...dependencies,
    isSameOriginRequest: () => false,
  });
  assert.equal(
    (
      await crossOrigin(
        request({ kind: "teacher", requestId, schoolCode: "B001" }),
      )
    ).status,
    403,
  );
  assert.deepEqual(calls, []);
});

test("validates operation identity and does not accept browser-supplied roles or codes", async () => {
  const { dependencies, calls } = createFixture();
  const handle = createSchoolManagementHandler(dependencies);
  for (const body of [
    { kind: "school", requestId: "bad" },
    { kind: "teacher", requestId, schoolCode: "B001", role: "admin" },
    { kind: "teacher", requestId, schoolCode: "B001", personalCode: "1001" },
  ])
    assert.equal((await handle(request(body))).status, 400);
  assert.equal(
    (await handle(request({ kind: "school", requestId }))).status,
    200,
  );
  assert.equal(calls.filter((call) => call === requestId).length, 1);
});

test("reports partial failures explicitly without leaking exception details", async () => {
  const { dependencies, calls } = createFixture();
  const handle = createSchoolManagementHandler({
    ...dependencies,
    createTeacher: async () => {
      throw new Error("private credential");
    },
  });
  const response = await handle(
    request({ kind: "teacher", requestId, schoolCode: "B001" }),
  );
  assert.equal(response.status, 503);
  assert.doesNotMatch(
    JSON.stringify(await response.json()),
    /private credential/,
  );
  assert.deepEqual(calls, ["authorize", "School management operation failed"]);
  const missing = createSchoolManagementHandler({
    ...dependencies,
    createSchool: async () => {
      throw new ProvisioningError(404);
    },
  });
  assert.equal(
    (await missing(request({ kind: "school", requestId }))).status,
    404,
  );
});
