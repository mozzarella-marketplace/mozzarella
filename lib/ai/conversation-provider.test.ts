import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import test from "node:test";

const runEnvironmentCheck = (
  script: string,
  extraEnv: {
    MAX_DAILY_MESSAGES?: string;
    MAX_MODEL_INPUT_CHARACTERS?: string;
    MAX_MODEL_OUTPUT_TOKENS?: string;
  } = {},
) =>
  execFileSync(
    process.execPath,
    [
      "--conditions=react-server",
      "--import",
      "tsx",
      "--input-type=module",
      "-e",
      script,
    ],
    {
      env: {
        NODE_ENV: "test",
        DATABASE_URL: "postgresql://localhost/test",
        ANTHROPIC_API_KEY: "test-key",
        ...extraEnv,
      },
      stdio: "pipe",
    },
  );

test("limits the complete text input sent to the model", () => {
  const script = `
    import assert from "node:assert/strict";
    import { createRequire } from "node:module";

    const require = createRequire(import.meta.url);
    const { env } = require("./lib/config/env.ts");
    const { isConversationInputWithinLimit } = require("./lib/ai/conversation-provider.ts");

    assert.equal(env.MAX_DAILY_MESSAGES, 100);
    assert.equal(env.MAX_MODEL_INPUT_CHARACTERS, 32768);
    assert.equal(env.MAX_MODEL_OUTPUT_TOKENS, 1024);
    assert.equal(
      isConversationInputWithinLimit({
        system: "s".repeat(32766),
        messages: [
          { role: "user", content: "x" },
          { role: "assistant", content: "x" },
        ],
      }),
      true,
    );
    assert.equal(
      isConversationInputWithinLimit({
        system: "s".repeat(32768),
        messages: [{ role: "user", content: "x" }],
      }),
      false,
    );
  `;

  assert.doesNotThrow(() => runEnvironmentCheck(script));
});

test("accepts environment overrides for all limits", () => {
  const script = `
    import assert from "node:assert/strict";
    import { createRequire } from "node:module";

    const require = createRequire(import.meta.url);
    const { env } = require("./lib/config/env.ts");

    assert.equal(env.MAX_DAILY_MESSAGES, 12);
    assert.equal(env.MAX_MODEL_INPUT_CHARACTERS, 2048);
    assert.equal(env.MAX_MODEL_OUTPUT_TOKENS, 512);
  `;

  assert.doesNotThrow(() =>
    runEnvironmentCheck(script, {
      MAX_DAILY_MESSAGES: "12",
      MAX_MODEL_INPUT_CHARACTERS: "2048",
      MAX_MODEL_OUTPUT_TOKENS: "512",
    }),
  );
});
