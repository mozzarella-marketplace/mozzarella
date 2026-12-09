import assert from "node:assert/strict";
import test from "node:test";
import { createStudentManagementHandler } from "./student-management-handler";
import { ProvisioningError } from "./provisioning";

const requestId = "389ef648-9677-4c50-9bb6-e960e33fcd91";
const request = (body: object) =>
  new Request("https://mozzarella.test/api/teacher/students", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

test("student creation uses only the authenticated teacher's school", async () => {
  const calls: { requestId: string; schoolCode: string }[] = [];
  const handler = createStudentManagementHandler({
    isSameOriginRequest: () => true,
    requireTeacherAuth: async () => ({ schoolCode: "B001" }),
    getAuthFailureStatus: () => null,
    createStudent: async (input) => {
      calls.push(input);
      return { id: input.requestId };
    },
    logError: () => {},
  });
  for (const body of [
    { requestId, schoolCode: "B002" },
    { requestId, role: "admin" },
    { requestId, personalCode: "1234" },
    { requestId: "invalid" },
  ]) {
    assert.equal((await handler(request(body))).status, 400);
  }
  assert.equal((await handler(request({ requestId }))).status, 200);
  assert.deepEqual(calls, [{ requestId, schoolCode: "B001" }]);
});

test("rejects cross-origin and non-teacher calls before creating accounts", async () => {
  let created = false;
  const dependencies = {
    isSameOriginRequest: () => true,
    requireTeacherAuth: async () => ({ schoolCode: "B001" }),
    getAuthFailureStatus: (error: unknown) => (error === "denied" ? 403 : null),
    createStudent: async () => {
      created = true;
      return {};
    },
    logError: () => {},
  };
  assert.equal(
    (
      await createStudentManagementHandler({
        ...dependencies,
        isSameOriginRequest: () => false,
      })(request({ requestId }))
    ).status,
    403,
  );
  assert.equal(
    (
      await createStudentManagementHandler({
        ...dependencies,
        requireTeacherAuth: async () => {
          throw "denied";
        },
      })(request({ requestId }))
    ).status,
    403,
  );
  assert.equal(created, false);
});

test("reports provisioning conflicts and partial failures without leaking details", async () => {
  const logs: string[] = [];
  const dependencies = {
    isSameOriginRequest: () => true,
    requireTeacherAuth: async () => ({ schoolCode: "B001" }),
    getAuthFailureStatus: () => null,
    createStudent: async () => {
      throw new Error("private credential");
    },
    logError: (message: string) => logs.push(message),
  };
  const response = await createStudentManagementHandler(dependencies)(
    request({ requestId }),
  );
  assert.equal(response.status, 503);
  assert.doesNotMatch(
    JSON.stringify(await response.json()),
    /private credential/,
  );
  assert.deepEqual(logs, ["Student account provisioning failed"]);
  const conflict = createStudentManagementHandler({
    ...dependencies,
    createStudent: async () => {
      throw new ProvisioningError(409);
    },
  });
  assert.equal((await conflict(request({ requestId }))).status, 409);
});
