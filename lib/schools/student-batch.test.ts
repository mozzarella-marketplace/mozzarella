import assert from "node:assert/strict";
import test from "node:test";
import { runStudentBatch, studentBatchSizeSchema } from "./student-batch";

test("batch size allows 1 through 100 students", () => {
  for (const count of [1, 100])
    assert.equal(studentBatchSizeSchema.safeParse(count).success, true);
  for (const count of [0, 101, 1.5])
    assert.equal(studentBatchSizeSchema.safeParse(count).success, false);
});

test("a failed batch retains its remaining requests and resumes without repeating completed ones", async () => {
  let saved: string[] = [];
  const calls: string[] = [];
  const dependencies = {
    persist: (requests: string[]) => {
      saved = requests;
    },
    onProgress: () => {},
    isActive: () => true,
    createStudent: async (id: string) => {
      calls.push(id);
      return id === "second" ? { status: 503, message: "retry" } : null;
    },
  };
  assert.deepEqual(
    await runStudentBatch(["first", "second", "third"], dependencies),
    {
      kind: "failure",
      status: 503,
      message: "retry",
    },
  );
  assert.deepEqual(saved, ["second", "third"]);
  const resumed = await runStudentBatch(saved, {
    ...dependencies,
    createStudent: async (id) => {
      calls.push(id);
      return null;
    },
  });
  assert.deepEqual(resumed, { kind: "complete" });
  assert.deepEqual(calls, ["first", "second", "second", "third"]);
  assert.deepEqual(saved, []);
});

test("storage failure or navigation never advances past an unconfirmed request", async () => {
  let saved: string[] = [];
  let writes = 0;
  const result = await runStudentBatch(["first", "second"], {
    persist: (requests) => {
      if (++writes === 2) throw new Error("storage unavailable");
      saved = requests;
    },
    createStudent: async () => null,
    onProgress: () => {},
    isActive: () => true,
  });
  assert.deepEqual(result, { kind: "storage_failure" });
  assert.deepEqual(saved, ["first", "second"]);

  let active = true;
  const interrupted = await runStudentBatch(["first", "second"], {
    persist: (requests) => {
      saved = requests;
    },
    createStudent: async () => {
      active = false;
      return null;
    },
    onProgress: () => {},
    isActive: () => active,
  });
  assert.deepEqual(interrupted, { kind: "interrupted" });
  assert.deepEqual(saved, ["first", "second"]);

  await assert.rejects(
    runStudentBatch(["first", "second"], {
      persist: (requests) => {
        saved = requests;
      },
      createStudent: async () => {
        throw new Error("response lost");
      },
      onProgress: () => {},
      isActive: () => true,
    }),
  );
  assert.deepEqual(saved, ["first", "second"]);
});
