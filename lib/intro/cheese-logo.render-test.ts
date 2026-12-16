import assert from "node:assert/strict";
import test from "node:test";
import { createElement, Fragment } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { CheeseLogo } from "@/components/cheese-logo";

test("logo gradients remain stable across render trees and distinct on the same page", () => {
  const header = createElement(CheeseLogo, { gradientId: "header-gradient" });
  const intro = createElement(CheeseLogo, { gradientId: "intro-gradient" });
  const standalone = renderToStaticMarkup(header);
  const together = renderToStaticMarkup(
    createElement(Fragment, null, header, intro),
  );

  assert.ok(together.startsWith(standalone));
  assert.match(together, /id="header-gradient"/);
  assert.match(together, /fill="url\(#header-gradient\)"/);
  assert.match(together, /id="intro-gradient"/);
  assert.match(together, /fill="url\(#intro-gradient\)"/);
});
