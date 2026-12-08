import assert from "node:assert/strict";
import test from "node:test";
import { AVATAR_GRID, avatarBodies } from "@/consts/avatar";
import { toggleAvatarAccessory } from "./accessories";
import { avatarConfigurationSchema } from "./configuration";
import { composeAvatar, composeAvatarAccessory } from "./compose";
import { defaultAvatarConfiguration } from "./defaults";
import { avatarOptions } from "./options";
import type { AvatarPixel } from "@/types/avatar";

test("validates complete configurations and rejects malformed or unknown selections", () => {
  for (const body of avatarOptions.body) {
    const configuration = { ...defaultAvatarConfiguration, body };
    assert.deepEqual(
      avatarConfigurationSchema.parse(configuration),
      configuration,
    );
  }
  for (const invalid of [
    null,
    {},
    { ...defaultAvatarConfiguration, body: "unknown" },
    { ...defaultAvatarConfiguration, eyes: "<script>" },
    { ...defaultAvatarConfiguration, mouth: 1 },
    { ...defaultAvatarConfiguration, body: "slim" },
    { ...defaultAvatarConfiguration, accessories: ["unknown"] },
    { ...defaultAvatarConfiguration, accessories: ["glasses", "glasses"] },
    { ...defaultAvatarConfiguration, accessories: ["headphones", "earrings"] },
    { ...defaultAvatarConfiguration, accessories: "glasses" },
    { ...defaultAvatarConfiguration, coins: 100 },
  ]) {
    assert.equal(avatarConfigurationSchema.safeParse(invalid).success, false);
  }
  for (const field of Object.keys(defaultAvatarConfiguration)) {
    const incomplete = { ...defaultAvatarConfiguration };
    Reflect.deleteProperty(incomplete, field);
    assert.equal(
      avatarConfigurationSchema.safeParse(incomplete).success,
      false,
    );
  }
});

test("ear accessories replace each other while glasses remain equipped", () => {
  assert.deepEqual(
    toggleAvatarAccessory(["glasses", "earrings"], "headphones"),
    ["glasses", "headphones"],
  );
  assert.deepEqual(
    toggleAvatarAccessory(["headphones", "glasses"], "earrings"),
    ["glasses", "earrings"],
  );
  assert.deepEqual(toggleAvatarAccessory(["glasses", "earrings"], "earrings"), [
    "glasses",
  ]);
  assert.deepEqual(toggleAvatarAccessory(["headphones"], "glasses"), [
    "headphones",
    "glasses",
  ]);
});

test("mustache can be equipped and removed alongside other accessories", () => {
  const accessories = toggleAvatarAccessory(
    ["glasses", "earrings"],
    "mustache",
  );
  assert.deepEqual(accessories, ["glasses", "earrings", "mustache"]);
  assert.equal(
    avatarConfigurationSchema.safeParse({
      ...defaultAvatarConfiguration,
      accessories,
    }).success,
    true,
  );
  assert.deepEqual(toggleAvatarAccessory(accessories, "mustache"), [
    "glasses",
    "earrings",
  ]);
});

test("accessory previews contain only the chosen accessory artwork", () => {
  for (const body of avatarOptions.body) {
    for (const accessory of avatarOptions.accessories) {
      const preview = composeAvatarAccessory(accessory, body);
      const full = composeAvatar({
        ...defaultAvatarConfiguration,
        body,
        accessories: [accessory],
      });
      for (const layer of preview.layers) {
        const fullPixels = full.layers.find(
          ({ name }) => name === layer.name,
        )!.pixels;
        if (layer.name !== "accessories" && layer.name !== "accessoriesBack") {
          assert.equal(layer.pixels.length, 0);
        } else if (accessory === "earrings") {
          const ears = avatarBodies[body].ears;
          const earringPixels = fullPixels.filter(
            (pixel) => pixel[4] === "gold" && pixel[1] >= ears.y + 2,
          );
          const shiftedPixels = earringPixels.map(
            ([x, y, width, height, color]): AvatarPixel => [
              x + (x < 16 ? 12 - ears.left : 19 - ears.right),
              y,
              width,
              height,
              color,
            ],
          );
          assert.deepEqual(layer.pixels, shiftedPixels);
        } else {
          assert.deepEqual(layer.pixels, fullPixels);
        }
        for (const [x, y, width, height] of layer.pixels) {
          assert.ok(x >= 0 && x + width <= 32 && y >= 11 && y + height <= 27);
        }
      }
    }
  }
});

test("earrings connect to the outside of each silhouette, not the cheeks", () => {
  const contains = (
    [x, y, width, height]: AvatarPixel,
    px: number,
    py: number,
  ) => px >= x && px < x + width && py >= y && py < y + height;
  for (const body of avatarOptions.body) {
    const bare = composeAvatar({ ...defaultAvatarConfiguration, body });
    const dressed = composeAvatar({
      ...defaultAvatarConfiguration,
      body,
      accessories: ["earrings"],
    });
    const bodyPixels = bare.layers.find(({ name }) => name === "body")!.pixels;
    const accessoryPixels = dressed.layers.find(
      ({ name }) => name === "accessories",
    )!.pixels;
    const earCenters = accessoryPixels
      .filter(([, , , , color]) =>
        ["cheese", "gold", "basil", "tomato"].includes(color),
      )
      .filter(
        ([x, y, width, height]) =>
          width === 1 &&
          height === 2 &&
          accessoryPixels.some(
            (pixel) =>
              pixel[4] === "ink" &&
              contains(pixel, x, y) &&
              contains(pixel, x, y + 1),
          ),
      );
    assert.equal(earCenters.length, 2);
    for (const [x, y] of earCenters) {
      assert.equal(
        bodyPixels.some((pixel) => contains(pixel, x, y)),
        false,
      );
      assert.ok(
        bodyPixels.some((pixel) => contains(pixel, x + (x < 16 ? 1 : -1), y)),
      );
      assert.ok(
        accessoryPixels.some(
          (pixel) => pixel[4] === "gold" && contains(pixel, x, y + 2),
        ),
      );
    }
    assert.deepEqual(
      dressed.layers.filter(({ name }) => name !== "accessories"),
      bare.layers.filter(({ name }) => name !== "accessories"),
    );
  }
});

test("every catalog option fits every body on the integer grid and changes the rendered pixels", () => {
  for (const body of avatarOptions.body) {
    const baseline = { ...defaultAvatarConfiguration, body };
    for (const [field, options] of Object.entries(avatarOptions)) {
      const results = options.map((option) => {
        const configuration = avatarConfigurationSchema.parse({
          ...baseline,
          [field]: field === "accessories" ? [option] : option,
        });
        const composition = composeAvatar(configuration);
        for (const { pixels } of composition.layers) {
          for (const [x, y, width, height, color] of pixels) {
            assert.ok([x, y, width, height].every(Number.isInteger));
            assert.ok(x >= 0 && y >= 0 && width > 0 && height > 0);
            assert.ok(x + width <= AVATAR_GRID.width);
            assert.ok(y + height <= AVATAR_GRID.height);
            assert.match(composition.colors[color], /^#[0-9a-f]{6}$/i);
          }
        }
        return JSON.stringify(
          composition.layers.map(({ pixels }) =>
            pixels.map(([x, y, width, height, color]) => [
              x,
              y,
              width,
              height,
              composition.colors[color],
            ]),
          ),
        );
      });
      assert.equal(new Set(results).size, options.length, `${body}: ${field}`);
    }
  }
});

test("composition is deterministic, does not mutate configuration, and uses canonical accessory order", () => {
  const configuration = {
    ...defaultAvatarConfiguration,
    accessories: [...avatarOptions.accessories],
  };
  const original = structuredClone(configuration);
  const first = composeAvatar(configuration);
  assert.deepEqual(composeAvatar(configuration), first);
  assert.deepEqual(
    composeAvatar({
      ...configuration,
      accessories: [...configuration.accessories].reverse(),
    }),
    first,
  );
  assert.deepEqual(configuration, original);
  assert.deepEqual(
    first.layers.map(({ name }) => name),
    ["accessoriesBack", "body", "eyes", "mouth", "details", "accessories"],
  );
  assert.ok(first.layers[0].pixels.length > 0);
  assert.ok(first.layers.at(-1)!.pixels.length > 0);
});

test("Caprese silhouettes are distinct and expression selections only affect their layers", () => {
  const baseline = composeAvatar(defaultAvatarConfiguration);
  const bodies = avatarOptions.body.map((body) =>
    composeAvatar({ ...defaultAvatarConfiguration, body }).layers.find(
      (layer) => layer.name === "body",
    ),
  );
  assert.equal(new Set(bodies.map((body) => JSON.stringify(body))).size, 4);
  const changed = composeAvatar({
    ...defaultAvatarConfiguration,
    mouth: "surprised",
  });
  for (let index = 0; index < baseline.layers.length; index++) {
    if (baseline.layers[index].name === "mouth") {
      assert.notDeepEqual(changed.layers[index], baseline.layers[index]);
    } else {
      assert.deepEqual(changed.layers[index], baseline.layers[index]);
    }
  }
});

test("basil has separate straight legs and balanced arms connected to its leaf", () => {
  const { layers } = composeAvatar({
    ...defaultAvatarConfiguration,
    body: "basil",
  });

  const pixels = layers.find(({ name }) => name === "body")!.pixels;
  const occupied = new Set<string>();
  for (const [x, y, width, height] of pixels) {
    for (let dx = 0; dx < width; dx++) {
      for (let dy = 0; dy < height; dy++) occupied.add(`${x + dx},${y + dy}`);
    }
  }
  for (let y = 30; y <= 35; y++) {
    for (let x = 0; x < 32; x++) {
      assert.equal(occupied.has(`${x},${y}`), occupied.has(`${31 - x},${y}`));
    }
  }
  for (let y = 30; y < 35; y++) {
    assert.ok(occupied.has(`12,${y}`));
    assert.ok(occupied.has(`19,${y}`));
    for (let x = 14; x < 18; x++) assert.ok(!occupied.has(`${x},${y}`));
  }
  for (let y = 21; y <= 24; y++) {
    for (let x = 4; x < 8; x++) {
      assert.equal(occupied.has(`${x},${y}`), occupied.has(`${33 - x},${y}`));
    }
  }
  for (const start of [
    [12, 35],
    [19, 35],
    [5, 24],
    [28, 24],
  ]) {
    const queue = [start];
    const visited = new Set<string>();
    while (queue.length) {
      const [x, y] = queue.shift()!;
      const key = `${x},${y}`;
      if (!occupied.has(key) || visited.has(key)) continue;
      visited.add(key);
      queue.push([x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]);
    }
    assert.ok(visited.has("15,28"));
  }
});

test("pizza has a closed, balanced outline and clear space beside its eyes", () => {
  const { layers } = composeAvatar({
    ...defaultAvatarConfiguration,
    body: "pizza",
  });
  const pixels = new Map<string, string>();
  for (const { pixels: rectangles } of layers) {
    for (const [x, y, width, height, color] of rectangles) {
      for (let dx = 0; dx < width; dx++) {
        for (let dy = 0; dy < height; dy++) {
          pixels.set(`${x + dx},${y + dy}`, color);
        }
      }
    }
  }
  for (const [position, color] of pixels) {
    if (color === "ink") continue;
    const [x, y] = position.split(",").map(Number);
    for (const [nx, ny] of [
      [x - 1, y],
      [x + 1, y],
      [x, y - 1],
      [x, y + 1],
    ]) {
      assert.ok(
        pixels.has(`${nx},${ny}`),
        `Open outline next to ${color} at ${position}`,
      );
    }
  }
  assert.equal(pixels.get("22,19"), "ink");
  assert.equal(pixels.get("21,19"), "gold");
  assert.equal(pixels.get("10,19"), "gold");
  assert.equal(pixels.has("23,19"), false);
  for (let y = 17; y < 22; y++) {
    for (let x = 0; x < AVATAR_GRID.width; x++) {
      assert.equal(
        pixels.has(`${x},${y}`),
        pixels.has(`${AVATAR_GRID.width - 1 - x},${y}`),
        `Unbalanced pizza silhouette at ${x},${y}`,
      );
    }
  }
});
