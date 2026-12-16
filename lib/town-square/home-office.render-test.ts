import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { HomeOffice } from "@/app/(protected)/home-office/_components/home-office";
import { CustomerEmptyState } from "@/app/(protected)/town-square/_components/customer-empty-state";
import { avatarColors } from "@/consts/avatar";
import { routes } from "@/consts/routes";
import { defaultAvatarConfiguration } from "@/lib/avatar/defaults";
import { getMessages } from "@/lib/i18n/messages";
import type { TownSquareCustomer } from "@/types/customer";

const customer = (
  id: string,
  overrides: Partial<TownSquareCustomer> = {},
): TownSquareCustomer => ({
  id,
  name: id,
  role: "Owner",
  businessName: "Business",
  city: "City",
  avatar: "🎨",
  domain: "Design",
  rewardCoins: 64,
  topic: "Topic",
  summary: "Request",
  tags: [],
  isCompleted: false,
  isStarted: false,
  lastActivityAt: null,
  completedAt: null,
  ...overrides,
});

const renderOffice = (customers: TownSquareCustomer[]) =>
  renderToStaticMarkup(
    createElement(HomeOffice, {
      customers,
      avatarConfiguration: { ...defaultAvatarConfiguration, body: "pizza" },
    }),
  );

test("office groups saved work and orders each section by latest activity", () => {
  const { homeOffice, townSquare } = getMessages();
  const markup = renderOffice([
    customer("untouched"),
    customer("old-started", { isStarted: true, lastActivityAt: 10 }),
    customer("old-completed", { isCompleted: true, completedAt: 20 }),
    customer("new-started", { isStarted: true, lastActivityAt: 30 }),
    customer("new-completed", { isCompleted: true, completedAt: 40 }),
    customer("unknown-completed", { isCompleted: true }),
  ]);
  const position = (id: string) =>
    markup.indexOf(`href="${routes.customer(id, "home-office")}"`);
  assert.ok(markup.includes(homeOffice.inProgress));
  assert.ok(markup.includes(homeOffice.completed));
  assert.ok(markup.includes(homeOffice.continue));
  assert.ok(markup.includes(townSquare.review));
  assert.ok(markup.includes(homeOffice.inProgressCount(2)));
  assert.ok(markup.includes(homeOffice.completedCount(3)));
  assert.ok(!markup.includes(homeOffice.findNewCustomer));
  const inProgressHeading = markup.match(
    /<h2 id="office-in-progress"[^>]*>(.*?)<\/h2>/,
  )?.[1];
  const completedHeading = markup.match(
    /<h2 id="office-completed"[^>]*>(.*?)<\/h2>/,
  )?.[1];
  assert.ok(inProgressHeading?.includes("<bdi>2</bdi>"));
  assert.ok(completedHeading?.includes("<bdi>3</bdi>"));
  assert.ok(position("new-started") < position("old-started"));
  assert.ok(position("old-started") < position("new-completed"));
  assert.ok(position("new-completed") < position("old-completed"));
  assert.ok(position("old-completed") < position("unknown-completed"));
  assert.equal(position("untouched"), -1);
  assert.match(markup, /<h3[^>]*>new-started<\/h3>/);
  assert.ok(!markup.includes("data-pixel-avatar"));
});

test("office offers the town square when there is no saved work", () => {
  const { homeOffice } = getMessages();
  const markup = renderOffice([customer("untouched")]);
  assert.ok(markup.includes(homeOffice.emptyTitle));
  assert.ok(markup.includes(homeOffice.emptyDescription));
  assert.ok(markup.includes("data-pixel-avatar"));
  assert.ok(markup.includes(avatarColors.gold));
  assert.ok(markup.includes(homeOffice.inProgressCount(0)));
  assert.ok(markup.includes(homeOffice.completedCount(0)));
  assert.ok(markup.includes(`href="${routes.townSquare}"`));
  assert.ok(
    !markup.includes(`href="${routes.customer("untouched", "home-office")}"`),
  );
});

test("office explains an empty section when the other has work", () => {
  const { homeOffice } = getMessages();
  const completed = renderOffice([
    customer("completed", { isCompleted: true }),
  ]);
  const started = renderOffice([customer("started", { isStarted: true })]);
  assert.ok(completed.includes(homeOffice.noProgress));
  assert.ok(completed.includes(`href="${routes.townSquare}"`));
  assert.ok(completed.includes(homeOffice.findNewCustomer));
  assert.ok(started.includes(homeOffice.noCompleted));
  assert.ok(!started.includes(homeOffice.findNewCustomer));
  assert.match(completed, /<h2 id="office-in-progress"[^>]*>.*?<bdi>0<\/bdi>/);
  assert.match(started, /<h2 id="office-completed"[^>]*>.*?<bdi>0<\/bdi>/);
});

test("town square directs students to the office when all customers are completed", () => {
  const { townSquare } = getMessages();
  const completed = renderToStaticMarkup(
    createElement(CustomerEmptyState, { allCompleted: true }),
  );
  const empty = renderToStaticMarkup(createElement(CustomerEmptyState));

  assert.ok(completed.includes(townSquare.emptyState.completedDescription));
  assert.ok(completed.includes(`href="${routes.homeOffice}"`));
  assert.ok(empty.includes(townSquare.emptyState.description));
  assert.ok(!empty.includes(`href="${routes.homeOffice}"`));
});
