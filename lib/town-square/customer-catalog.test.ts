import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { customers } from "../../prisma/customers";
import { customerProblemBriefSchema } from "@/lib/customer-problem";
import { seedCustomerTagSlugs, seedTags } from "../../prisma/customer-tags";
import {
  curriculumSkills,
  curriculumTopics,
  customerSkills,
} from "../../prisma/curriculum";
import { newCustomersSql, seedSql } from "../../prisma/generate-seed-sql";

test("catalog contains distinct, active customers with complete problem briefs", () => {
  assert.equal(customers.length % 3, 0);
  for (const field of ["id", "name", "businessName", "avatar"] as const) {
    assert.equal(
      new Set(customers.map((customer) => customer[field])).size,
      customers.length,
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
      customers.length,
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

test("customer rewards provide a range of powers of two", () => {
  assert.ok(new Set(customers.map(({ rewardCoins }) => rewardCoins)).size >= 4);
  for (const customer of customers) {
    assert.ok(
      customer.rewardCoins > 0 &&
        Number.isInteger(Math.log2(customer.rewardCoins)),
    );
  }
});

test("every customer has distinct known skills in a topic", () => {
  assert.deepEqual(
    new Set(Object.keys(customerSkills)),
    new Set(customers.map(({ id }) => id)),
  );
  const topicIds = new Set(curriculumTopics.map(({ id }) => id));
  const skillIds = new Set(curriculumSkills.map(({ id }) => id));
  assert.equal(skillIds.size, curriculumSkills.length);
  for (const skill of curriculumSkills) assert.ok(topicIds.has(skill.topicId));
  for (const skills of Object.values(customerSkills)) {
    assert.ok(skills.length);
    assert.equal(new Set(skills).size, skills.length);
    for (const skill of skills) assert.ok(skillIds.has(skill));
  }
  assert.deepEqual(new Set(Object.values(customerSkills).flat()), skillIds);
});

test("the new scenarios expand scarce skills and include a matrix-basics cutoff", () => {
  for (const skill of [
    "division-remainder",
    "string-operations",
    "character-traversal",
    "linear-search",
    "array-aggregation",
    "array-extremes",
    "matrix-basics",
  ] as const) {
    assert.ok(
      Object.values(customerSkills).filter((skills) => skills.includes(skill))
        .length >= 2,
      skill,
    );
  }

  const matrixPosition = curriculumSkills.findIndex(
    (skill) => skill.id === "matrix-basics",
  );
  const availableSkills = new Set(
    curriculumSkills.slice(0, matrixPosition + 1).map((skill) => skill.id),
  );
  assert.ok(
    Object.values(customerSkills).some(
      (skills) =>
        skills.includes("matrix-basics") &&
        skills.every((skill) => availableSkills.has(skill)),
    ),
  );
});

test("standalone SQL matches the current migration and seed", () => {
  assert.equal(
    readFileSync(new URL("../../prisma/seed.sql", import.meta.url), "utf8"),
    seedSql,
  );
  assert.equal(
    readFileSync(
      new URL("../../prisma/add-teen-customers.sql", import.meta.url),
      "utf8",
    ),
    newCustomersSql,
  );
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
