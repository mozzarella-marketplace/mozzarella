import assert from "node:assert/strict";
import test from "node:test";
import type {
  CustomerSummary,
  TeacherCurriculum,
  TownSquareCustomer,
} from "@/types/customer";
import {
  availableCustomers,
  customerSortSchema,
  filterCustomers,
  filterCustomersByCurriculum,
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

test("accepts existing saved sort values and rejects unknown values", () => {
  for (const value of ["default", "rewardAscending", "rewardDescending"]) {
    assert.equal(customerSortSchema.safeParse(value).success, true);
  }
  assert.equal(customerSortSchema.safeParse("unknown").success, false);
});

test("town square excludes completed customers but keeps started and untouched customers", () => {
  const entries: TownSquareCustomer[] = [
    {
      ...bakery,
      isCompleted: false,
      isStarted: false,
      lastActivityAt: null,
      completedAt: null,
    },
    {
      ...pool,
      isCompleted: false,
      isStarted: true,
      lastActivityAt: 10,
      completedAt: null,
    },
    {
      ...library,
      isCompleted: true,
      isStarted: false,
      lastActivityAt: 10,
      completedAt: 20,
    },
  ];

  assert.deepEqual(ids(availableCustomers(entries)), ["bakery", "pool"]);
  assert.deepEqual(availableCustomers([entries[2]]), []);
  assert.equal(entries.length, 3);
});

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

test("default order prioritizes recent activity, then random new customers, then recent completions", (context) => {
  context.mock.method(Math, "random", () => 0);
  const entries = [
    { ...bakery, id: "started-old", isStarted: true, lastActivityAt: 10 },
    { ...bakery, id: "fresh-1" },
    { ...bakery, id: "completed-old", isCompleted: true, completedAt: 20 },
    { ...bakery, id: "started-new", isStarted: true, lastActivityAt: 30 },
    { ...bakery, id: "fresh-2" },
    { ...bakery, id: "completed-new", isCompleted: true, completedAt: 40 },
    { ...bakery, id: "completed-unknown", isCompleted: true },
  ];

  assert.deepEqual(ids(shuffleCustomers(entries)), [
    "started-new",
    "started-old",
    "fresh-1",
    "fresh-2",
    "completed-new",
    "completed-old",
    "completed-unknown",
  ]);
  assert.deepEqual(
    ids(sortCustomersByReward(shuffleCustomers(entries), "default")),
    ids(shuffleCustomers(entries)),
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

test("curriculum cutoff requires every classified skill to be in range and excludes unreviewed customers", () => {
  const curriculum: TeacherCurriculum = {
    skills: [
      {
        id: "counter",
        label: "מונה",
        topicId: "loops",
        topicLabel: "לולאות",
        position: 0,
      },
      {
        id: "sum",
        label: "צובר",
        topicId: "loops",
        topicLabel: "לולאות",
        position: 1,
      },
      {
        id: "array",
        label: "מערך",
        topicId: "arrays",
        topicLabel: "מערכים",
        position: 2,
      },
    ],
    customers: {
      bakery: { reviewed: true, skillIds: ["counter", "sum"] },
      pool: { reviewed: true, skillIds: ["counter", "array"] },
      library: { reviewed: false, skillIds: [] },
    },
  };
  assert.deepEqual(
    ids(
      filterCustomersByCurriculum(customers, curriculum, "", new Set(), "sum"),
    ),
    ["bakery"],
  );
  assert.deepEqual(
    ids(
      filterCustomersByCurriculum(
        customers,
        curriculum,
        "arrays",
        new Set(),
        "",
      ),
    ),
    ["pool"],
  );
  assert.deepEqual(
    ids(
      filterCustomersByCurriculum(
        customers,
        curriculum,
        "",
        new Set(["counter", "array"]),
        "",
      ),
    ),
    ["bakery", "pool"],
  );
  assert.deepEqual(
    ids(filterCustomersByCurriculum(customers, curriculum, "", new Set(), "")),
    ["bakery", "pool", "library"],
  );
  assert.deepEqual(
    ids(
      filterCustomersByCurriculum(
        customers,
        curriculum,
        "",
        new Set(),
        "missing",
      ),
    ),
    [],
  );
});
