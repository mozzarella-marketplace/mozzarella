import assert from "node:assert/strict";
import { test } from "node:test";
import { logger } from "@/lib/logging/logger";
import { avatarConfigurationSchema } from "./configuration";
import { defaultAvatarConfiguration } from "./defaults";
import { getStudentAvatarConfiguration } from "./student-configuration";

test("legacy students get a valid deterministic default without sharing mutable state", () => {
  for (const missing of [null, undefined]) {
    const configuration = getStudentAvatarConfiguration(missing);
    assert.deepEqual(configuration, defaultAvatarConfiguration);
    assert.equal(
      avatarConfigurationSchema.safeParse(configuration).success,
      true,
    );
    configuration.accessories.push("glasses");
    assert.deepEqual(getStudentAvatarConfiguration(missing).accessories, []);
  }
});

test("preserves valid saved customization instead of reassigning the default", () => {
  const saved = {
    body: "basil",
    eyes: "happy",
    mouth: "grin",
    accessories: ["earrings", "glasses"],
  };
  assert.deepEqual(getStudentAvatarConfiguration(saved), saved);
});

test("corrupt stored configurations fall back and log no stored content", (context) => {
  const log = context.mock.method(logger, "error", () => {});

  for (const invalid of [
    {},
    "private-student-content",
    { ...defaultAvatarConfiguration, body: "unknown" },
    { ...defaultAvatarConfiguration, eyes: null },
    { ...defaultAvatarConfiguration, accessories: ["glasses", "glasses"] },
  ]) {
    assert.deepEqual(
      getStudentAvatarConfiguration(invalid),
      defaultAvatarConfiguration,
    );
  }

  assert.equal(log.mock.callCount(), 5);
  for (const { arguments: args } of log.mock.calls) {
    assert.deepEqual(args, [
      "Stored student avatar configuration is invalid; using default",
    ]);
  }
});
