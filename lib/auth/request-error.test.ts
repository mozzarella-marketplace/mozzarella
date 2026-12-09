import assert from "node:assert/strict";
import test from "node:test";
import { getMessages } from "@/lib/i18n/messages";
import { getRequestErrorMessage } from "./request-error";

test("only an authentication failure asks the user to sign in again", () => {
  const fallback = "Other failure";
  assert.equal(
    getRequestErrorMessage(401, fallback),
    getMessages().auth.sessionExpired,
  );
  assert.equal(getRequestErrorMessage(403, fallback), fallback);
  assert.equal(getRequestErrorMessage(503, fallback), fallback);
});
