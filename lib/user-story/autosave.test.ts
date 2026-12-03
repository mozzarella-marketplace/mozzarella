import assert from "node:assert/strict";
import { setTimeout as wait } from "node:timers/promises";
import test from "node:test";
import { createUserStoryAutosave, type UserStorySaveStatus } from "./autosave";

test("debounces edits and saves a cleared story", async () => {
  const saves: string[] = [];
  const statuses: UserStorySaveStatus[] = [];
  const autosave = createUserStoryAutosave({
    initialContent: "existing",
    delay: 20,
    save: async (content) => {
      saves.push(content);
    },
    onStatusChange: (status) => statuses.push(status),
  });

  autosave.update("first");
  autosave.update("latest");
  assert.deepEqual(saves, []);
  await wait(60);
  assert.deepEqual(saves, ["latest"]);
  assert.equal(statuses.at(-1), "saved");

  autosave.update("");
  await wait(60);
  assert.deepEqual(saves, ["latest", ""]);
  assert.equal(statuses.at(-1), "saved");
  autosave.dispose();
});

test("serializes saves and flushes the latest edit on disposal", async () => {
  const saves: string[] = [];
  const statuses: UserStorySaveStatus[] = [];
  let finishFirst = () => {};
  const firstSave = new Promise<void>((resolve) => {
    finishFirst = resolve;
  });
  const autosave = createUserStoryAutosave({
    initialContent: "original",
    delay: 20,
    save: async (content) => {
      saves.push(content);
      if (saves.length === 1) {
        await firstSave;
      }
    },
    onStatusChange: (status) => statuses.push(status),
  });

  autosave.update("first");
  autosave.retry();
  autosave.update("original");
  await wait(60);
  assert.deepEqual(saves, ["first"]);
  assert.notEqual(statuses.at(-1), "saved");
  autosave.dispose();
  finishFirst();
  await wait(0);
  assert.deepEqual(saves, ["first", "original"]);
});

test("reports a failed save and retries the latest content", async () => {
  const saves: string[] = [];
  const statuses: UserStorySaveStatus[] = [];
  const autosave = createUserStoryAutosave({
    initialContent: "",
    delay: 20,
    save: async (content) => {
      saves.push(content);
      if (saves.length === 1) {
        throw new Error("offline");
      }
    },
    onStatusChange: (status) => statuses.push(status),
  });

  autosave.update("draft");
  autosave.retry();
  await wait(0);
  assert.equal(statuses.at(-1), "error");
  autosave.retry();
  await wait(0);
  assert.deepEqual(saves, ["draft", "draft"]);
  assert.equal(statuses.at(-1), "saved");
  autosave.dispose();
});
