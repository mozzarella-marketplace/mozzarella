import assert from "node:assert/strict";
import test from "node:test";
import { codeReviewOutputSchema, parseCodeReview } from "./code-review";

test("review output schema requires the verdict and reply without extra fields", () => {
  assert.deepEqual(codeReviewOutputSchema, {
    type: "object",
    properties: {
      accepted: { type: "boolean" },
      reply: { type: "string" },
    },
    required: ["accepted", "reply"],
    additionalProperties: false,
  });
});

test("review validation accepts valid verdicts and rejects malformed output", () => {
  assert.deepEqual(parseCodeReview('{"accepted":true,"reply":" תודה " }'), {
    accepted: true,
    reply: "תודה",
  });
  assert.deepEqual(parseCodeReview('{"accepted":false,"reply":"חסר פרט"}'), {
    accepted: false,
    reply: "חסר פרט",
  });
  for (const text of [
    "לא תקין",
    '{"accepted":"true","reply":"תודה"}',
    '{"accepted":true,"reply":"   "}',
    '{"accepted":true,"reply":"תודה","extra":1}',
  ]) {
    assert.equal(parseCodeReview(text), null);
  }
});
