import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import {
  runAccountBatch,
  accountBatchSizeSchema,
  adminAccountBatchSizeSchema,
  schoolAccountBatchSchema,
  restoreSchoolAccountBatch,
} from "./account-batch";

const createStorage = () => {
  const saved = new Map<string, string>();
  return {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem: (key: string, value: string) => {
      saved.set(key, value);
    },
    removeItem: (key: string) => {
      saved.delete(key);
    },
  };
};

test("restores an existing teacher student batch without losing its request IDs", () => {
  const storage = createStorage();
  const requests = Array.from({ length: 100 }, () => randomUUID());
  storage.setItem("legacy", JSON.stringify(requests));
  const expected = { role: "student", requests };
  assert.deepEqual(
    restoreSchoolAccountBatch(storage, "current", "legacy"),
    expected,
  );
  assert.equal(storage.getItem("legacy"), null);
  assert.deepEqual(
    restoreSchoolAccountBatch(storage, "current", "legacy"),
    expected,
  );
});

test("restoring a current batch never overwrites it with an older teacher batch", () => {
  const storage = createStorage();
  const current = { role: "teacher", requests: [randomUUID()] };
  const legacy = JSON.stringify([randomUUID()]);
  storage.setItem("current", JSON.stringify(current));
  storage.setItem("legacy", legacy);
  assert.deepEqual(
    restoreSchoolAccountBatch(storage, "current", "legacy"),
    current,
  );
  assert.equal(storage.getItem("legacy"), legacy);
});

test("failed or invalid legacy batch migration retains the original queue", () => {
  const storage = createStorage();
  const legacy = JSON.stringify([randomUUID()]);
  storage.setItem("legacy", legacy);
  assert.throws(() =>
    restoreSchoolAccountBatch(
      {
        ...storage,
        setItem: () => {
          throw new Error("storage unavailable");
        },
      },
      "current",
      "legacy",
    ),
  );
  assert.equal(storage.getItem("legacy"), legacy);
  storage.setItem("legacy", '["invalid"]');
  assert.throws(() => restoreSchoolAccountBatch(storage, "current", "legacy"));
  assert.equal(storage.getItem("legacy"), '["invalid"]');
  assert.equal(storage.getItem("current"), null);
});

test("batch size allows 1 through 100 accounts", () => {
  for (const count of [1, 100])
    assert.equal(accountBatchSizeSchema.safeParse(count).success, true);
  for (const count of [0, 101, 1.5])
    assert.equal(accountBatchSizeSchema.safeParse(count).success, false);
});

test("admin batch size allows 1 through 99 accounts", () => {
  for (const count of [1, 99])
    assert.equal(adminAccountBatchSizeSchema.safeParse(count).success, true);
  for (const count of [0, 100, 1.5])
    assert.equal(adminAccountBatchSizeSchema.safeParse(count).success, false);
});

test("saved school batches require a role and valid pending request IDs", () => {
  const requestId = "9c457a4b-5ed0-4913-91b5-dbf902e5f125";
  for (const role of ["teacher", "student"]) {
    assert.equal(
      schoolAccountBatchSchema.safeParse({ role, requests: [requestId] })
        .success,
      true,
    );
  }
  for (const batch of [
    { role: "admin", requests: [requestId] },
    { role: "teacher", requests: [] },
    { role: "student", requests: ["invalid"] },
  ]) {
    assert.equal(schoolAccountBatchSchema.safeParse(batch).success, false);
  }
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
    createAccount: async (id: string) => {
      calls.push(id);
      return id === "second" ? { status: 503, message: "retry" } : null;
    },
  };
  assert.deepEqual(
    await runAccountBatch(["first", "second", "third"], dependencies),
    {
      kind: "failure",
      status: 503,
      message: "retry",
    },
  );
  assert.deepEqual(saved, ["second", "third"]);
  const resumed = await runAccountBatch(saved, {
    ...dependencies,
    createAccount: async (id) => {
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
  const result = await runAccountBatch(["first", "second"], {
    persist: (requests) => {
      if (++writes === 2) throw new Error("storage unavailable");
      saved = requests;
    },
    createAccount: async () => null,
    onProgress: () => {},
    isActive: () => true,
  });
  assert.deepEqual(result, { kind: "storage_failure" });
  assert.deepEqual(saved, ["first", "second"]);

  let active = true;
  const interrupted = await runAccountBatch(["first", "second"], {
    persist: (requests) => {
      saved = requests;
    },
    createAccount: async () => {
      active = false;
      return null;
    },
    onProgress: () => {},
    isActive: () => active,
  });
  assert.deepEqual(interrupted, { kind: "interrupted" });
  assert.deepEqual(saved, ["first", "second"]);

  await assert.rejects(
    runAccountBatch(["first", "second"], {
      persist: (requests) => {
        saved = requests;
      },
      createAccount: async () => {
        throw new Error("response lost");
      },
      onProgress: () => {},
      isActive: () => true,
    }),
  );
  assert.deepEqual(saved, ["first", "second"]);
});
