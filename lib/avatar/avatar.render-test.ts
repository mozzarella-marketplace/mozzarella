import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { PixelAvatar } from "@/components/avatar/pixel-avatar";
import { StudentAvatar } from "@/components/avatar/student-avatar";
import { defaultAvatarConfiguration } from "./defaults";
import { avatarOptions } from "./options";

test("SVG rendering preserves crisp grid geometry and transparency at different sizes", () => {
  for (const body of avatarOptions.body) {
    const configuration = { ...defaultAvatarConfiguration, body };
    const render = (size: number) =>
      renderToStaticMarkup(createElement(PixelAvatar, { configuration, size }));
    const grid = render(32);
    for (const size of [32, 64, 96, 128, 192, 77]) {
      const svg = render(size);
      assert.equal(svg, render(size));
      assert.match(svg, /viewBox="0 0 32 40"/);
      assert.match(
        svg,
        new RegExp(`width="${size}" height="${(size * 40) / 32}"`),
      );
      assert.match(svg, /shape-rendering="crispEdges"/);
      assert.match(svg, /image-rendering:pixelated/);
      assert.equal(
        svg.slice(svg.indexOf("<g")),
        grid.slice(grid.indexOf("<g")),
      );
      assert.doesNotMatch(svg, /<(image|filter|circle|path)\b/);
      assert.doesNotMatch(svg, /<rect x="0" y="0" width="32" height="40"/);
    }
  }
});

test("SVGs have an accessible name when meaningful, and are hidden when decorative", () => {
  const decorative = renderToStaticMarkup(
    createElement(PixelAvatar, { configuration: defaultAvatarConfiguration }),
  );
  assert.match(decorative, /aria-hidden="true"/);
  assert.doesNotMatch(decorative, /role="img"/);
  const meaningful = renderToStaticMarkup(
    createElement(PixelAvatar, {
      configuration: defaultAvatarConfiguration,
      label: 'Student <avatar> "one"',
    }),
  );
  assert.match(meaningful, /role="img"/);
  assert.match(
    meaningful,
    /aria-label="Student &lt;avatar&gt; &quot;one&quot;"/,
  );
  assert.doesNotMatch(meaningful, /aria-hidden/);
});

test("student avatars reuse the renderer, fall back when absent, and support display sizes", () => {
  const fallback = renderToStaticMarkup(
    createElement(PixelAvatar, {
      configuration: defaultAvatarConfiguration,
      size: 32,
    }),
  );
  for (const configuration of [undefined, null, defaultAvatarConfiguration]) {
    assert.equal(
      renderToStaticMarkup(createElement(StudentAvatar, { configuration })),
      fallback,
    );
  }

  const configuration = {
    ...defaultAvatarConfiguration,
    body: "pizza" as const,
    accessories: ["glasses" as const],
  };
  for (const size of [32, 64, 128]) {
    const props = {
      configuration,
      size,
      label: "Student",
      className: "shrink-0",
    };
    const student = renderToStaticMarkup(createElement(StudentAvatar, props));
    assert.equal(
      student,
      renderToStaticMarkup(createElement(PixelAvatar, props)),
    );
    assert.notEqual(student, fallback);
  }
});
