import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import test from "node:test";

test("requests structured review output without changing ordinary conversations", () => {
  const script = `
    import assert from "node:assert/strict";
    import { createRequire } from "node:module";

    const require = createRequire(import.meta.url);
    const { anthropicConversationProvider } = require("./lib/ai/anthropic-provider.ts");
    const { codeReviewOutputSchema } = require("./lib/ai/code-review.ts");

    const requests = [];
    globalThis.fetch = async (_url, options) => {
      requests.push(JSON.parse(options.body));
      return Response.json({
        stop_reason: requests.length === 3 ? "refusal" : "end_turn",
        content: [{ type: "text", text: '{"accepted":false,"reply":"Needs work"}' }],
      });
    };

    const input = { system: "test", messages: [{ role: "user", content: "test" }] };
    await anthropicConversationProvider.generateReply(input);
    const review = await anthropicConversationProvider.generateReply({
      ...input,
      outputSchema: codeReviewOutputSchema,
    });

    assert.equal(requests[0].output_config, undefined);
    assert.equal(requests[0].max_tokens, 800);
    assert.deepEqual(requests[1].output_config, {
      format: { type: "json_schema", schema: codeReviewOutputSchema },
    });
    assert.deepEqual(review, {
      kind: "success",
      reply: '{"accepted":false,"reply":"Needs work"}',
    });
    assert.deepEqual(
      await anthropicConversationProvider.generateReply({
        ...input,
        outputSchema: codeReviewOutputSchema,
      }),
      { kind: "failure", reason: "refused" },
    );
  `;

  assert.doesNotThrow(() =>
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
          MAX_MODEL_OUTPUT_TOKENS: "800",
        },
        stdio: "pipe",
      },
    ),
  );
});
