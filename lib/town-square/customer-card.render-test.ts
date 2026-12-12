import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { CustomerCard } from "@/app/(protected)/town-square/_components/customer-card";
import { getMessages } from "@/lib/i18n/messages";
import type { TownSquareCustomer } from "@/types/customer";

const customer: TownSquareCustomer = {
  id: "customer",
  name: "Customer",
  role: "Owner",
  businessName: "Shop",
  city: "City",
  avatar: "🎨",
  domain: "Design",
  rewardCoins: 64,
  topic: "Task topic",
  summary: "Customer request",
  tags: [],
  isCompleted: false,
};

test("customer card shows skills to staff and the task topic to students", () => {
  const student = renderToStaticMarkup(
    createElement(CustomerCard, { customer }),
  );
  assert.match(student, /<bdi>Task topic<\/bdi>/);
  assert.doesNotMatch(student, /Skill one/);

  const staff = renderToStaticMarkup(
    createElement(CustomerCard, {
      customer,
      curriculum: { reviewed: true, skills: ["Skill one", "Skill two"] },
    }),
  );
  assert.match(staff, /<bdi>Skill one, Skill two<\/bdi>/);
  assert.match(
    staff,
    /\{\u2060<\/span><bdi>Skill one, Skill two<\/bdi><span[^>]*>\u2060\}/,
  );
  assert.doesNotMatch(staff, /Task topic|מיומנויות לתרגול/);

  const unreviewed = renderToStaticMarkup(
    createElement(CustomerCard, {
      customer,
      curriculum: { reviewed: false, skills: [] },
    }),
  );
  assert.ok(unreviewed.includes(getMessages().townSquare.curriculumUnreviewed));
  assert.doesNotMatch(unreviewed, /Task topic/);
});
