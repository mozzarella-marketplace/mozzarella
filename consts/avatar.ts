import type {
  AvatarAccessory,
  AvatarBody,
  AvatarColor,
  AvatarLayers,
  AvatarPixel,
} from "@/types/avatar";

export const AVATAR_GRID = { width: 32, height: 40 } as const;

export const AVATAR_LAYER_ORDER = [
  "accessoriesBack",
  "body",
  "eyes",
  "mouth",
  "details",
  "accessories",
] as const;

export const avatarColors: Record<AvatarColor, string> = {
  ink: "#292838",
  white: "#fff4df",
  cheese: "#fff1cc",
  crust: "#d9b675",
  basil: "#68a060",
  basilShadow: "#3d7049",
  tomato: "#e57862",
  tomatoShadow: "#af5149",
  gold: "#efc76c",
};

export const avatarBodies = {
  mozzarella: {
    ears: { left: 5, right: 26, y: 17, color: "cheese" },
    body: [
      [11, 10, 10, 2, "ink"],
      [8, 12, 16, 3, "ink"],
      [6, 15, 20, 13, "ink"],
      [8, 28, 16, 3, "ink"],
      [11, 31, 10, 1, "ink"],
      [9, 13, 14, 3, "cheese"],
      [7, 16, 18, 11, "cheese"],
      [9, 27, 14, 3, "crust"],
      [10, 27, 12, 2, "cheese"],
      [9, 16, 2, 4, "white"],
      [4, 21, 2, 4, "ink"],
      [26, 21, 2, 4, "ink"],
      [11, 32, 3, 3, "ink"],
      [18, 32, 3, 3, "ink"],
      [10, 35, 5, 1, "ink"],
      [17, 35, 5, 1, "ink"],
    ],
    details: [
      [13, 6, 6, 4, "ink"],
      [12, 4, 3, 3, "ink"],
      [17, 4, 3, 3, "ink"],
      [13, 5, 2, 2, "cheese"],
      [17, 5, 2, 2, "cheese"],
      [14, 7, 4, 2, "cheese"],
      [13, 9, 6, 1, "basil"],
      [19, 7, 5, 2, "basil"],
    ],
  },
  pizza: {
    ears: { left: 8, right: 23, y: 17, color: "gold" },
    body: [
      [5, 8, 22, 6, "ink"],
      [6, 9, 20, 4, "crust"],
      [7, 9, 18, 2, "gold"],
      [6, 14, 20, 1, "ink"],
      [7, 15, 18, 1, "ink"],
      [8, 16, 16, 1, "ink"],
      [9, 17, 14, 5, "ink"],
      [10, 22, 12, 5, "ink"],
      [12, 27, 8, 4, "ink"],
      [14, 31, 4, 3, "ink"],
      [7, 14, 18, 1, "gold"],
      [8, 15, 16, 1, "gold"],
      [9, 16, 14, 1, "gold"],
      [10, 17, 12, 5, "gold"],
      [11, 22, 10, 4, "gold"],
      [13, 26, 6, 4, "gold"],
      [15, 30, 2, 3, "gold"],
      [11, 14, 3, 2, "tomato"],
      [19, 16, 3, 2, "tomato"],
      [13, 24, 3, 2, "tomato"],
      [8, 14, 3, 1, "white"],
      [9, 15, 2, 1, "white"],
      [5, 20, 4, 1, "ink"],
      [23, 20, 4, 1, "ink"],
      [12, 31, 1, 4, "ink"],
      [19, 31, 1, 4, "ink"],
      [10, 35, 4, 1, "ink"],
      [19, 35, 4, 1, "ink"],
    ],
    details: [
      [16, 11, 5, 2, "basil"],
      [17, 10, 3, 1, "basilShadow"],
    ],
  },
  basil: {
    ears: { left: 7, right: 26, y: 17, color: "basil" },
    body: [
      [21, 5, 4, 2, "ink"],
      [16, 7, 10, 3, "ink"],
      [11, 10, 15, 3, "ink"],
      [8, 13, 18, 11, "ink"],
      [9, 24, 14, 4, "ink"],
      [12, 28, 8, 2, "ink"],
      [17, 8, 8, 3, "basil"],
      [12, 11, 13, 3, "basil"],
      [9, 14, 16, 9, "basil"],
      [10, 23, 12, 4, "basilShadow"],
      [13, 27, 6, 2, "basilShadow"],
      [12, 13, 2, 2, "white"],
      [12, 29, 2, 6, "ink"],
      [18, 29, 2, 6, "ink"],
      [10, 35, 5, 1, "ink"],
      [17, 35, 5, 1, "ink"],
      [6, 21, 2, 1, "ink"],
      [5, 21, 1, 3, "ink"],
      [4, 24, 3, 1, "ink"],
      [26, 21, 2, 1, "ink"],
      [28, 21, 1, 3, "ink"],
      [27, 24, 3, 1, "ink"],
    ],
  },
  tomato: {
    ears: { left: 4, right: 27, y: 17, color: "tomato" },
    body: [
      [10, 11, 12, 2, "ink"],
      [7, 13, 18, 3, "ink"],
      [5, 16, 22, 11, "ink"],
      [7, 27, 18, 3, "ink"],
      [11, 30, 10, 1, "ink"],
      [8, 14, 16, 3, "tomato"],
      [6, 17, 20, 9, "tomato"],
      [8, 26, 16, 3, "tomatoShadow"],
      [10, 26, 12, 2, "tomato"],
      [8, 17, 2, 3, "white"],
      [3, 21, 2, 4, "ink"],
      [27, 21, 2, 4, "ink"],
      [11, 31, 3, 4, "ink"],
      [18, 31, 3, 4, "ink"],
      [10, 35, 5, 1, "ink"],
      [17, 35, 5, 1, "ink"],
    ],
    details: [
      [15, 6, 2, 6, "basilShadow"],
      [10, 9, 5, 2, "basil"],
      [17, 9, 6, 2, "basil"],
      [12, 11, 3, 3, "basil"],
      [17, 11, 3, 3, "basil"],
    ],
  },
} satisfies Record<string, AvatarBody>;

export const avatarEyes = {
  bright: {
    eyes: [
      [11, 18, 2, 3, "ink"],
      [19, 18, 2, 3, "ink"],
    ],
  },
  relaxed: {
    eyes: [
      [10, 18, 3, 1, "ink"],
      [19, 18, 3, 1, "ink"],
      [11, 19, 2, 2, "ink"],
      [19, 19, 2, 2, "ink"],
    ],
  },
  happy: {
    eyes: [
      [11, 18, 2, 1, "ink"],
      [10, 19, 1, 1, "ink"],
      [13, 19, 1, 1, "ink"],
      [19, 18, 2, 1, "ink"],
      [18, 19, 1, 1, "ink"],
      [21, 19, 1, 1, "ink"],
    ],
  },
} satisfies Record<string, AvatarLayers>;

export const avatarMouths = {
  smile: {
    mouth: [
      [13, 22, 1, 1, "ink"],
      [18, 22, 1, 1, "ink"],
      [14, 23, 4, 1, "ink"],
    ],
  },
  grin: {
    mouth: [
      [14, 23, 4, 2, "ink"],
      [15, 23, 2, 1, "white"],
    ],
  },
  calm: { mouth: [[14, 23, 4, 1, "ink"]] },
  surprised: {
    mouth: [
      [15, 22, 2, 3, "ink"],
      [15, 22, 1, 1, "white"],
    ],
  },
} satisfies Record<string, AvatarLayers>;

export const avatarEarringPixels = (x: number, y: number): AvatarPixel[] => [
  [x, y + 2, 1, 1, "gold"],
  [x - 1, y + 3, 1, 2, "gold"],
  [x + 1, y + 3, 1, 2, "gold"],
  [x - 1, y + 5, 3, 1, "gold"],
];

export const avatarAccessories = {
  glasses: () => ({
    accessories: [
      [9, 17, 6, 1, "ink"],
      [17, 17, 6, 1, "ink"],
      [9, 18, 1, 4, "ink"],
      [14, 18, 1, 4, "ink"],
      [17, 18, 1, 4, "ink"],
      [22, 18, 1, 4, "ink"],
      [9, 22, 6, 1, "ink"],
      [17, 22, 6, 1, "ink"],
      [15, 19, 2, 1, "ink"],
    ],
  }),
  headphones: () => ({
    accessoriesBack: [
      [7, 13, 18, 2, "ink"],
      [7, 15, 2, 7, "ink"],
      [23, 15, 2, 7, "ink"],
    ],
    accessories: [
      [6, 17, 3, 6, "ink"],
      [23, 17, 3, 6, "ink"],
      [6, 18, 2, 4, "gold"],
      [24, 18, 2, 4, "gold"],
    ],
  }),
  earrings: ({ ears }) => ({
    accessories: [ears.left, ears.right].flatMap((x): AvatarPixel[] => [
      [x - 1, ears.y - 1, 3, 4, "ink"],
      [x, ears.y, 1, 2, ears.color],
      ...avatarEarringPixels(x, ears.y),
    ]),
  }),
  mustache: () => ({
    accessories: [
      [14, 21, 4, 1, "ink"],
      [12, 22, 3, 1, "ink"],
      [17, 22, 3, 1, "ink"],
    ],
  }),
} satisfies Record<string, AvatarAccessory>;
