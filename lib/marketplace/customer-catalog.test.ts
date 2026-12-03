import assert from "node:assert/strict";
import { test } from "node:test";
import customers from "../../prisma/customers.json";
import { customerProblemBriefSchema } from "@/lib/customer-problem";
import { seedCustomerTagSlugs, seedTags } from "../../prisma/customer-tags";

test("catalog contains 20 distinct, active customers with complete problem briefs", () => {
  assert.equal(customers.length, 20);

  for (const field of ["id", "name", "businessName"] as const) {
    assert.equal(
      new Set(customers.map((customer) => customer[field])).size,
      20,
    );
  }

  for (const customer of customers) {
    assert.equal(customer.isActive, true);
    const brief = customerProblemBriefSchema.parse(customer.problemBrief);
    assert.ok(brief.background, `Missing customer background: ${customer.id}`);
  }
});

test("every customer has a distinct personality and speaking style beyond their role and workplace", () => {
  for (const field of ["personality", "speakingStyle"] as const) {
    assert.equal(
      new Set(customers.map((customer) => customer[field].trim())).size,
      20,
      `Customer ${field} values must be distinct`,
    );
  }

  for (const customer of customers) {
    for (const voice of [customer.personality, customer.speakingStyle]) {
      assert.ok(voice.trim().length > 0, customer.id);
      assert.ok(!voice.includes(customer.role), customer.id);
      assert.ok(!voice.includes(customer.businessName), customer.id);
    }
  }
});

test("every catalog customer has tags, and every seeded tag is used", () => {
  const catalogIds = new Set(customers.map(({ id }) => id));

  assert.deepEqual(new Set(Object.keys(seedCustomerTagSlugs)), catalogIds);
  for (const slugs of Object.values(seedCustomerTagSlugs)) {
    assert.ok(slugs.length > 0);
    assert.equal(new Set(slugs).size, slugs.length);
  }

  assert.deepEqual(
    new Set(Object.values(seedCustomerTagSlugs).flat()),
    new Set(seedTags.map(({ slug }) => slug)),
  );
});

test("rewards consistently reflect difficulty across the catalog", () => {
  const rewards: Record<string, number> = {
    beginner: 80,
    intermediate: 130,
    advanced: 180,
  };

  assert.deepEqual(
    new Set(customers.map(({ difficulty }) => difficulty)),
    new Set(Object.keys(rewards)),
  );

  for (const customer of customers) {
    assert.equal(customer.rewardCoins, rewards[customer.difficulty]);
  }
});

test("student scenario text does not name programming techniques", () => {
  const techniqueNames =
    /רקורסי|לולאות|לולאה|מערכים|משתנים|אלגורית|מתודות|פונקציות|תנאים ולוגיקה|recurs|algorithm|if\s*\/\s*else/i;

  for (const customer of customers) {
    const text = JSON.stringify({
      topic: customer.topic,
      summary: customer.summary,
      personality: customer.personality,
      speakingStyle: customer.speakingStyle,
      problemBrief: customer.problemBrief,
    });

    assert.doesNotMatch(text, techniqueNames, customer.id);
  }
});
