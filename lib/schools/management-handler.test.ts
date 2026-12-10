import assert from "node:assert/strict";
import test from "node:test";
import type { CurrentUser } from "@/lib/auth/current-user";
import { createSchoolManagementHandler } from "./management-handler";
import { ProvisioningError } from "./provisioning";

const requestId = "389ef648-9677-4c50-9bb6-e960e33fcd91";
const request = (body: object) =>
  new Request("https://mozzarella.test/api/admin/schools", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
const createFixture = (
  user: Pick<CurrentUser, "id" | "role" | "schoolCode"> = {
    id: "admin",
    role: "admin",
    schoolCode: "AD00",
  },
) => {
  const calls: string[] = [];
  const schoolInputs: { requestId: string; name: string; city: string }[] = [];
  const dependencies = {
    isSameOriginRequest: () => true,
    requireAuth: async () => {
      calls.push("authorize");
      return user;
    },
    getAuthFailureStatus: (error: unknown) => (error === "denied" ? 403 : null),
    createSchool: async (input: {
      requestId: string;
      name: string;
      city: string;
    }) => {
      calls.push(input.requestId);
      schoolInputs.push(input);
      return {
        id: input.requestId,
        schoolCode: "B001",
        name: input.name,
        city: input.city,
      };
    },
    updateSchool: async (input: {
      schoolCode: string;
      name: string;
      city: string;
    }) => {
      calls.push(`update:${input.schoolCode}`);
      return { id: "school", ...input };
    },
    createTeacher: async (input: { requestId: string; schoolCode: string }) => {
      calls.push(input.requestId);
      return { id: input.requestId };
    },
    createStudent: async (input: { requestId: string; schoolCode: string }) => {
      calls.push(`student:${input.requestId}`);
      return { id: input.requestId };
    },
    logError: (message: string) => {
      calls.push(message);
    },
    removeAccount: async (input: { schoolCode: string; accountId: string }) => {
      calls.push(`remove:${input.schoolCode}:${input.accountId}`);
      return { success: true };
    },
  };
  return { calls, dependencies, schoolInputs };
};

test("rejects unauthenticated and cross-origin calls before any provisioning work", async () => {
  const { dependencies, calls } = createFixture();
  const denied = createSchoolManagementHandler({
    ...dependencies,
    requireAuth: async () => {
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

test("rejects account editing and validates authorized removal requests", async () => {
  const { dependencies, calls } = createFixture();
  const handle = createSchoolManagementHandler(dependencies);
  for (const body of [
    {
      kind: "updateAccount",
      schoolCode: "B001",
      accountId: requestId,
      role: "student",
    },
    { kind: "removeAccount", schoolCode: "B001", accountId: "" },
    {
      kind: "removeAccount",
      schoolCode: "B001",
      accountId: requestId,
      personalCode: "1001",
    },
  ])
    assert.equal((await handle(request(body))).status, 400);
  calls.length = 0;
  assert.equal(
    (
      await handle(
        request({
          kind: "removeAccount",
          schoolCode: "B001",
          accountId: requestId,
        }),
      )
    ).status,
    200,
  );
  assert.deepEqual(calls, ["authorize", `remove:B001:${requestId}`]);
  calls.length = 0;
  const denied = createSchoolManagementHandler({
    ...dependencies,
    requireAuth: async () => {
      throw "denied";
    },
  });
  assert.equal(
    (
      await denied(
        request({
          kind: "removeAccount",
          schoolCode: "B001",
          accountId: requestId,
        }),
      )
    ).status,
    403,
  );
  const crossOrigin = createSchoolManagementHandler({
    ...dependencies,
    isSameOriginRequest: () => false,
  });
  assert.equal(
    (
      await crossOrigin(
        request({
          kind: "removeAccount",
          schoolCode: "B001",
          accountId: requestId,
        }),
      )
    ).status,
    403,
  );
  assert.deepEqual(calls, []);
});

test("validates operation identity and does not accept browser-supplied roles or codes", async () => {
  const { dependencies, calls, schoolInputs } = createFixture();
  const handle = createSchoolManagementHandler(dependencies);
  for (const body of [
    { kind: "school", requestId: "bad" },
    { kind: "school", requestId, name: " ", city: "Tel Aviv" },
    { kind: "updateSchool", schoolCode: "B001", name: "School", city: "" },
    { kind: "teacher", requestId, schoolCode: "B001", role: "admin" },
    { kind: "teacher", requestId, schoolCode: "B001", personalCode: "1001" },
  ])
    assert.equal((await handle(request(body))).status, 400);
  assert.equal(
    (
      await handle(
        request({
          kind: "school",
          requestId,
          name: "School",
          city: "Tel Aviv",
        }),
      )
    ).status,
    200,
  );
  assert.equal(calls.filter((call) => call === requestId).length, 1);
  assert.deepEqual(schoolInputs, [
    { requestId, name: "School", city: "Tel Aviv" },
  ]);
});

test("updates school details by school code", async () => {
  const { dependencies, calls } = createFixture();
  const handle = createSchoolManagementHandler(dependencies);
  const response = await handle(
    request({
      kind: "updateSchool",
      schoolCode: "B001",
      name: "New school name",
      city: "Haifa",
    }),
  );
  assert.equal(response.status, 200);
  assert.deepEqual(calls, ["authorize", "update:B001"]);
});

test("routes student account creation to student provisioning", async () => {
  const { dependencies, calls } = createFixture();
  const handle = createSchoolManagementHandler(dependencies);
  const response = await handle(
    request({ kind: "student", requestId, schoolCode: "B001" }),
  );
  assert.equal(response.status, 200);
  assert.deepEqual(calls, ["authorize", `student:${requestId}`]);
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
    (
      await missing(
        request({
          kind: "school",
          requestId,
          name: "School",
          city: "Tel Aviv",
        }),
      )
    ).status,
    404,
  );
  const missingSchool = createSchoolManagementHandler({
    ...dependencies,
    updateSchool: async () => {
      throw new ProvisioningError(404);
    },
  });
  assert.equal(
    (
      await missingSchool(
        request({
          kind: "updateSchool",
          schoolCode: "B001",
          name: "School",
          city: "Tel Aviv",
        }),
      )
    ).status,
    404,
  );
});

test("teachers can manage school details and both account roles in their own school", async () => {
  const { dependencies, calls } = createFixture({
    id: "teacher",
    role: "teacher",
    schoolCode: "B001",
  });
  const handle = createSchoolManagementHandler(dependencies);
  for (const { operation, expected } of [
    {
      operation: {
        kind: "updateSchool",
        schoolCode: "B001",
        name: "School",
        city: "Haifa",
      },
      expected: "update:B001",
    },
    {
      operation: { kind: "teacher", schoolCode: "B001", requestId },
      expected: requestId,
    },
    {
      operation: { kind: "student", schoolCode: "B001", requestId },
      expected: `student:${requestId}`,
    },
    {
      operation: {
        kind: "removeAccount",
        schoolCode: "B001",
        accountId: "another-teacher",
      },
      expected: "remove:B001:another-teacher",
    },
  ]) {
    calls.length = 0;
    assert.equal((await handle(request(operation))).status, 200);
    assert.deepEqual(calls, ["authorize", expected]);
  }
});

test("teachers cannot create schools or mutate another school", async () => {
  const { dependencies, calls } = createFixture({
    id: "teacher",
    role: "teacher",
    schoolCode: "B001",
  });
  const handle = createSchoolManagementHandler(dependencies);
  for (const operation of [
    { kind: "school", requestId, name: "School", city: "Haifa" },
    {
      kind: "updateSchool",
      schoolCode: "B002",
      name: "School",
      city: "Haifa",
    },
    { kind: "teacher", schoolCode: "B002", requestId },
    { kind: "student", schoolCode: "B002", requestId },
    {
      kind: "removeAccount",
      schoolCode: "B002",
      accountId: "another-teacher",
    },
    { kind: "teacher", schoolCode: "AD00", requestId },
  ]) {
    calls.length = 0;
    assert.equal((await handle(request(operation))).status, 403);
    assert.deepEqual(calls, ["authorize"]);
  }
});

test("teachers cannot remove themselves or supply a different acting identity", async () => {
  const { dependencies, calls } = createFixture({
    id: "teacher",
    role: "teacher",
    schoolCode: "B001",
  });
  const handle = createSchoolManagementHandler(dependencies);
  const operation = {
    kind: "removeAccount",
    schoolCode: "B001",
    accountId: "teacher",
  };
  assert.equal((await handle(request(operation))).status, 403);
  assert.equal(
    (await handle(request({ ...operation, userId: "another-teacher" }))).status,
    400,
  );
  assert.deepEqual(calls, ["authorize", "authorize"]);
});

test("students and invalid staff identities cannot manage schools", async () => {
  for (const identity of [
    { role: "student", schoolCode: "B001" },
    { role: "teacher", schoolCode: "AD00" },
    { role: "admin", schoolCode: "B001" },
  ] as const) {
    const { dependencies, calls } = createFixture({
      id: "actor",
      ...identity,
    });
    const handle = createSchoolManagementHandler(dependencies);
    assert.equal(
      (
        await handle(
          request({ kind: "student", schoolCode: "B001", requestId }),
        )
      ).status,
      403,
    );
    assert.deepEqual(calls, ["authorize"]);
  }
});
