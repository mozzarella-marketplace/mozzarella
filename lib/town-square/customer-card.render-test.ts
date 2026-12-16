import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { CustomerCard } from "@/app/(protected)/town-square/_components/customer-card";
import { PedagogyBanner } from "@/app/(protected)/town-square/_components/pedagogy-banner";
import { CustomerBreadcrumbs } from "@/app/(protected)/town-square/[id]/_components/customer-breadcrumbs";
import { routes } from "@/consts/routes";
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
  isStarted: false,
  lastActivityAt: null,
  completedAt: null,
};

test("started cards show progress and completed cards retain their completed state", () => {
  const { townSquare } = getMessages();
  const fresh = renderToStaticMarkup(createElement(CustomerCard, { customer }));
  const started = renderToStaticMarkup(
    createElement(CustomerCard, {
      customer: { ...customer, isStarted: true },
    }),
  );
  const completed = renderToStaticMarkup(
    createElement(CustomerCard, {
      customer: { ...customer, isStarted: true, isCompleted: true },
    }),
  );

  assert.ok(!fresh.includes(townSquare.started));
  assert.ok(started.includes(townSquare.started));
  assert.ok(started.includes(townSquare.continueAction(customer.name)));
  assert.ok(started.includes("bg-secondary"));
  assert.ok(completed.includes(townSquare.completed));
  assert.ok(completed.includes(townSquare.reviewAction(customer.name)));
  assert.ok(!completed.includes(townSquare.started));
});

test("customer links and breadcrumbs preserve the selected origin", () => {
  const { navigation } = getMessages();
  for (const fromHomeOffice of [false, true]) {
    const markup = renderToStaticMarkup(
      createElement(CustomerCard, { customer, fromHomeOffice }),
    );
    const breadcrumb = renderToStaticMarkup(
      createElement(CustomerBreadcrumbs, {
        customerName: customer.name,
        fromHomeOffice,
      }),
    );
    assert.ok(
      markup.includes(
        `href="${routes.customer(customer.id, fromHomeOffice ? "home-office" : undefined)}"`,
      ),
    );
    assert.ok(
      breadcrumb.includes(
        `href="${fromHomeOffice ? routes.homeOffice : routes.townSquare}"`,
      ),
    );
    assert.ok(
      breadcrumb.includes(
        fromHomeOffice ? navigation.homeOffice : navigation.townSquare,
      ),
    );
    assert.match(breadcrumb, /aria-current="page"[^>]*>Customer<\/span>/);
  }
});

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

test("the waiting-customer banner addresses staff and students appropriately", () => {
  const avatars = ["🎨", "🏀"];
  const student = renderToStaticMarkup(
    createElement(PedagogyBanner, { avatars, isCurriculumView: false }),
  );
  const staff = renderToStaticMarkup(
    createElement(PedagogyBanner, { avatars, isCurriculumView: true }),
  );
  assert.ok(student.includes("2 לקוחות ממתינים לך"));
  assert.ok(staff.includes("2 לקוחות ממתינים לתלמידים שלך"));
});
