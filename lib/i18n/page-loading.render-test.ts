import assert from "node:assert/strict";
import test from "node:test";
import { createElement, type FC } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import AdminLoading from "@/app/(protected)/admin/loading";
import SchoolLoading from "@/app/(protected)/admin/schools/[schoolCode]/loading";
import FactoryShopLoading from "@/app/(protected)/factory-shop/loading";
import HomeOfficeLoading from "@/app/(protected)/home-office/loading";
import TeacherLoading from "@/app/(protected)/teacher/loading";
import CustomerLoading from "@/app/(protected)/town-square/[id]/loading";
import TownSquareLoading from "@/app/(protected)/town-square/loading";
import LoginLoading from "@/app/login/loading";
import { getMessages } from "@/lib/i18n/messages";

test("page loading states announce loading without focusable placeholders", () => {
  for (const Component of [
    AdminLoading,
    SchoolLoading,
    FactoryShopLoading,
    HomeOfficeLoading,
    TeacherLoading,
    CustomerLoading,
    TownSquareLoading,
    LoginLoading,
  ] satisfies FC[]) {
    const markup = renderToStaticMarkup(createElement(Component));
    assert.ok(markup.includes('role="status"'));
    assert.ok(markup.includes(getMessages().app.loading));
    assert.ok(markup.includes('aria-hidden="true"'));
    assert.ok(markup.includes("motion-reduce:animate-none"));
    assert.doesNotMatch(markup, /<(?:a|button|input|select|textarea)\b/);
  }
});

test("loading states preserve the page-specific responsive layouts", () => {
  const render = (Component: FC) =>
    renderToStaticMarkup(createElement(Component));
  assert.ok(render(LoginLoading).includes("max-w-lg"));
  assert.ok(render(HomeOfficeLoading).includes(getMessages().homeOffice.title));
  assert.ok(
    render(FactoryShopLoading).includes(
      "content:grid-cols-[minmax(0,18rem)_minmax(0,1fr)]",
    ),
  );
  assert.ok(render(CustomerLoading).includes("lg:grid-cols-2"));
  assert.ok(render(AdminLoading).includes("content:grid-cols-2"));
  assert.ok(render(TeacherLoading).includes("content:grid-cols-3"));
  assert.ok(render(SchoolLoading).includes("h-10 w-48"));
  assert.ok(!render(TeacherLoading).includes("h-10 w-48"));
  const townSquare = render(TownSquareLoading);
  assert.ok(townSquare.includes("lg:grid-cols-3"));
  assert.ok(!townSquare.includes(getMessages().townSquare.title()));
  assert.ok(!townSquare.includes(getMessages().townSquare.curriculumTitle()));
});
