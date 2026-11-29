import type { TagSummary } from "../types/customer";

// Interests and real-world contexts students can relate to; never programming concepts.
export const seedTags = [
  { slug: "food", label: "אוכל" },
  { slug: "small-business", label: "עסק קטן" },
  { slug: "shopping", label: "קניות" },
  { slug: "flowers-and-gifts", label: "פרחים ומתנות" },
  { slug: "movies", label: "קולנוע" },
  { slug: "culture", label: "תרבות ומופעים" },
  { slug: "leisure", label: "פנאי ובילוי" },
  { slug: "environment", label: "איכות הסביבה" },
  { slug: "bicycles", label: "אופניים" },
  { slug: "sports", label: "ספורט" },
  { slug: "books", label: "ספרים" },
  { slug: "community", label: "קהילה" },
  { slug: "arts-and-crafts", label: "יצירה" },
  { slug: "design", label: "עיצוב" },
  { slug: "families", label: "משפחות וילדים" },
  { slug: "nature", label: "טבע" },
  { slug: "volunteering", label: "התנדבות" },
  { slug: "hiking", label: "טיולים" },
] as const satisfies readonly TagSummary[];

type SeedTagSlug = (typeof seedTags)[number]["slug"];

export const seedCustomerTagSlugs: Record<string, SeedTagSlug[]> = {
  "b7c5a100-2026-4a10-8c20-000000000001": ["food", "small-business"],
  "b7c5a100-2026-4a10-8c20-000000000002": ["culture", "community"],
  "b7c5a100-2026-4a10-8c20-000000000003": [
    "flowers-and-gifts",
    "small-business",
  ],
  "b7c5a100-2026-4a10-8c20-000000000004": ["bicycles", "leisure"],
  "b7c5a100-2026-4a10-8c20-000000000005": ["food", "arts-and-crafts"],
  "b7c5a100-2026-4a10-8c20-000000000006": [
    "books",
    "volunteering",
    "community",
  ],
  "b7c5a100-2026-4a10-8c20-000000000007": ["movies", "leisure"],
  "b7c5a100-2026-4a10-8c20-000000000008": [
    "food",
    "shopping",
    "small-business",
  ],
  "b7c5a100-2026-4a10-8c20-000000000009": [
    "flowers-and-gifts",
    "shopping",
    "small-business",
  ],
  "b7c5a100-2026-4a10-8c20-000000000010": ["sports", "leisure", "families"],
  "b7c5a100-2026-4a10-8c20-000000000011": ["arts-and-crafts", "community"],
  "b7c5a100-2026-4a10-8c20-000000000012": ["leisure", "community", "families"],
  "b7c5a100-2026-4a10-8c20-000000000013": ["volunteering", "community"],
  "b7c5a100-2026-4a10-8c20-000000000014": ["environment", "community"],
  "b7c5a100-2026-4a10-8c20-000000000015": ["nature", "food"],
  "b7c5a100-2026-4a10-8c20-000000000016": ["culture", "leisure"],
  "b7c5a100-2026-4a10-8c20-000000000017": ["hiking", "nature"],
  "b7c5a100-2026-4a10-8c20-000000000018": ["flowers-and-gifts", "design"],
  "b7c5a100-2026-4a10-8c20-000000000019": ["sports", "leisure", "families"],
  "b7c5a100-2026-4a10-8c20-000000000020": ["design", "small-business"],
};
