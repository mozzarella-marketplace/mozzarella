import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { prisma } from "@/prisma/prisma";
import { seedProductTips } from "@/prisma/seed-product-tips";
import { selectNextTip } from "./select-next-tip";

const runId = `tip-seed-test-${Date.now()}`;
const locale = runId;
const schoolCode = `${runId}-school`;
const userId = `${runId}-student`;
const tip = (key: string) => ({
  key,
  title: key,
  body: "body",
  action: "action",
});

before(async () => {
  await prisma.school.create({
    data: { schoolCode, name: "טיפים", city: "חיפה" },
  });
  await prisma.user.create({
    data: {
      id: userId,
      keycloakUserId: userId,
      schoolCode,
      personalCode: "S1",
    },
  });
});

after(async () => {
  await prisma.productTip.deleteMany({ where: { locale } });
  await prisma.user.deleteMany({ where: { schoolCode } });
  await prisma.school.delete({ where: { schoolCode } });
  await prisma.$disconnect();
});

test("inserting and reordering tips preserves identities, activation, and student progress", async () => {
  await seedProductTips(prisma, locale, [tip("a"), tip("b"), tip("c")]);
  const original = await prisma.productTip.findMany({
    where: { locale },
    orderBy: { displayOrder: "asc" },
  });
  await prisma.productTip.update({
    where: { locale_key: { locale, key: "a" } },
    data: { isActive: false },
  });
  await prisma.productTip.create({
    data: {
      ...tip("unseeded"),
      locale,
      displayOrder: -2147483648,
      isActive: false,
    },
  });
  await prisma.productTipProgress.create({
    data: { userId, locale, lastDisplayOrder: 20 },
  });

  const revised = [tip("new"), tip("a"), tip("b"), tip("c")];
  await seedProductTips(prisma, locale, revised);
  await seedProductTips(prisma, locale, revised);

  const seeded = await prisma.productTip.findMany({
    where: { locale, key: { in: revised.map(({ key }) => key) } },
    orderBy: { displayOrder: "asc" },
  });
  assert.deepEqual(
    seeded.map(({ key, displayOrder }) => [key, displayOrder]),
    [
      ["new", 10],
      ["a", 20],
      ["b", 30],
      ["c", 40],
    ],
  );
  assert.deepEqual(
    seeded.slice(1).map(({ id }) => id),
    original.map(({ id }) => id),
  );
  assert.equal(seeded[1].isActive, false);
  const progress = await prisma.productTipProgress.findUniqueOrThrow({
    where: { userId_locale: { userId, locale } },
  });
  assert.equal(progress.lastDisplayOrder, 30);
  assert.equal(
    selectNextTip(
      seeded.filter(({ isActive }) => isActive),
      progress.lastDisplayOrder,
    )?.key,
    "c",
  );
  assert.equal(
    (
      await prisma.productTip.findUniqueOrThrow({
        where: { locale_key: { locale, key: "unseeded" } },
      })
    ).displayOrder,
    -2147483648,
  );

  await seedProductTips(prisma, locale, [
    tip("b"),
    tip("c"),
    tip("a"),
    tip("new"),
  ]);
  const reordered = await prisma.productTip.findMany({
    where: { locale, isActive: true },
    orderBy: { displayOrder: "asc" },
  });
  const reorderedProgress = await prisma.productTipProgress.findUniqueOrThrow({
    where: { userId_locale: { userId, locale } },
  });
  assert.equal(reorderedProgress.lastDisplayOrder, 10);
  assert.equal(
    selectNextTip(reordered, reorderedProgress.lastDisplayOrder)?.key,
    "c",
  );
});

test("a conflicting unseeded tip leaves the bank and cursor unchanged", async () => {
  await prisma.productTip.update({
    where: { locale_key: { locale, key: "unseeded" } },
    data: { displayOrder: 50 },
  });
  const before = await prisma.productTip.findMany({
    where: { locale },
    orderBy: { displayOrder: "asc" },
  });
  const progressBefore = await prisma.productTipProgress.findUniqueOrThrow({
    where: { userId_locale: { userId, locale } },
  });

  await assert.rejects(
    seedProductTips(prisma, locale, [
      tip("b"),
      tip("c"),
      tip("a"),
      tip("new"),
      tip("another"),
    ]),
    /conflicts with an unseeded tip/,
  );
  assert.deepEqual(
    await prisma.productTip.findMany({
      where: { locale },
      orderBy: { displayOrder: "asc" },
    }),
    before,
  );
  assert.deepEqual(
    await prisma.productTipProgress.findUniqueOrThrow({
      where: { userId_locale: { userId, locale } },
    }),
    progressBefore,
  );
});
