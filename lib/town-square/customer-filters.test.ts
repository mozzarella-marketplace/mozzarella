import assert from "node:assert/strict";
import test from "node:test";
import type { CustomerSummary } from "@/types/customer";
import {
  filterCustomers,
  getCustomerTags,
  shuffleCustomers,
  sortCustomersByReward,
} from "./customer-filters";

const createCustomer = (
  overrides: Partial<CustomerSummary> & Pick<CustomerSummary, "id">,
): CustomerSummary => ({
  name: "לקוח",
  role: "בעלים",
  businessName: "עסק",
  city: "חיפה",
  avatar: "🙂",
  domain: "שירות",
  rewardCoins: 80,
  topic: "נושא",
  summary: "תיאור",
  tags: [],
  ...overrides,
});

const food = { slug: "food", label: "אוכל" };
const sports = { slug: "sports", label: "ספורט" };
const bakery = createCustomer({ id: "bakery", tags: [food] });
const pool = createCustomer({
  id: "pool",
  businessName: "בריכה",
  tags: [sports],
});
const library = createCustomer({ id: "library", tags: [] });
const customers = [bakery, pool, library];
const noFilters = { query: "", tagSlugs: new Set<string>() };

const ids = (result: CustomerSummary[]) => result.map(({ id }) => id);

test("sorts filtered customers by reward in either direction without changing their order otherwise", () => {
  const original = [
    createCustomer({ id: "middle", rewardCoins: 80 }),
    createCustomer({ id: "high", rewardCoins: 150 }),
    createCustomer({ id: "low", rewardCoins: 20 }),
    createCustomer({ id: "equal", rewardCoins: 80 }),
  ];

  assert.deepEqual(ids(sortCustomersByReward(original, "rewardAscending")), [
    "low",
    "middle",
    "equal",
    "high",
  ]);
  assert.deepEqual(ids(sortCustomersByReward(original, "rewardDescending")), [
    "high",
    "middle",
    "equal",
    "low",
  ]);
  assert.deepEqual(ids(sortCustomersByReward(original, "default")), [
    "middle",
    "high",
    "low",
    "equal",
  ]);
  assert.deepEqual(ids(original), ["middle", "high", "low", "equal"]);
});

test("shuffles customers without changing the original list", (context) => {
  context.mock.method(Math, "random", () => 0);

  assert.deepEqual(ids(shuffleCustomers(customers)), [
    "pool",
    "library",
    "bakery",
  ]);
  assert.deepEqual(ids(customers), ["bakery", "pool", "library"]);
  assert.deepEqual(shuffleCustomers([]), []);
});

test("returns every customer when no filters are set", () => {
  assert.deepEqual(ids(filterCustomers(customers, noFilters)), [
    "bakery",
    "pool",
    "library",
  ]);
});

test("keeps customers that have any selected tag", () => {
  assert.deepEqual(
    ids(
      filterCustomers(customers, {
        ...noFilters,
        tagSlugs: new Set(["food", "sports"]),
      }),
    ),
    ["bakery", "pool"],
  );
});

test("does not match tag labels from text search", () => {
  assert.deepEqual(
    ids(filterCustomers(customers, { ...noFilters, query: " ספורט " })),
    [],
  );
});

test("combines tag filters with search text", () => {
  assert.deepEqual(
    ids(
      filterCustomers(customers, {
        query: "בריכה",
        tagSlugs: new Set(["food", "sports"]),
      }),
    ),
    ["pool"],
  );
});

test("keeps completed customers last when customers are filtered and shuffled", (context) => {
  context.mock.method(Math, "random", () => 0);
  const completed = { ...pool, isCompleted: true };
  const available = { ...bakery, isCompleted: false };

  const result = filterCustomers(
    shuffleCustomers([available, completed]),
    noFilters,
  );
  assert.deepEqual(
    result.map(({ id, isCompleted }) => [id, isCompleted]),
    [
      ["bakery", false],
      ["pool", true],
    ],
  );
});

test("lists each tag once, sorted by label", () => {
  assert.deepEqual(
    getCustomerTags([
      pool,
      bakery,
      createCustomer({ id: "cafe", tags: [food] }),
    ]),
    [food, sports],
  );
});
