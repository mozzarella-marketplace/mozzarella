import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { after, before, mock, test } from "node:test";
import { PrismaPg } from "@prisma/adapter-pg";
import { env } from "@/lib/config/env";
import { PrismaClient } from "@/lib/generated/prisma/client";

const prisma = new PrismaClient({
  adapter: new PrismaPg(
    { connectionString: env.DATABASE_URL, max: 1 },
    { schema: "pg_temp" },
  ),
});

before(async () => {
  await prisma.$executeRaw`
    CREATE TEMP TABLE "product_tips" (
      "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      "key" TEXT NOT NULL, "locale" TEXT NOT NULL, "title" TEXT NOT NULL,
      "body" TEXT NOT NULL, "action" TEXT NOT NULL,
      "is_active" BOOLEAN NOT NULL DEFAULT true, "display_order" INTEGER,
      "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE ("locale", "key"), UNIQUE ("locale", "display_order")
    )
  `;
  await prisma.$executeRaw`
    CREATE TEMP TABLE "product_tip_progress" ("user_id" TEXT PRIMARY KEY)
  `;
  await prisma.$executeRaw`
    INSERT INTO "product_tips" ("key", "locale", "title", "body", "action", "display_order")
    VALUES ('legacy', 'he', 'title', 'body', 'action', 10)
  `;
  await prisma.$executeRaw`INSERT INTO "product_tip_progress" VALUES ('student')`;
  const migration = await readFile(
    "prisma/migrations/20261210150000_random_product_tips/migration.sql",
    "utf8",
  );
  await prisma.$executeRawUnsafe(migration);
  globalThis.prismaClient = prisma;
});

after(async () => {
  await prisma.$disconnect();
});

test("migration preserves tips and removes rotation data", async () => {
  assert.equal(await prisma.productTip.count(), 1);
  const [result] = await prisma.$queryRaw<{ progress: string | null }[]>`
    SELECT to_regclass('pg_temp.product_tip_progress')::text AS progress
  `;
  assert.equal(result.progress, null);
});

test("selects only active tips in the requested locale and handles empty banks", async () => {
  const { deliverRandomProductTip } = await import("./delivery");
  assert.equal(await deliverRandomProductTip("am"), null);
  await prisma.productTip.createMany({
    data: [
      {
        key: "disabled",
        locale: "am",
        title: "x",
        body: "x",
        action: "x",
        isActive: false,
      },
      {
        key: "only",
        locale: "am",
        title: "title",
        body: "body",
        action: "action",
      },
      { key: "other", locale: "en", title: "x", body: "x", action: "x" },
    ],
  });
  assert.deepEqual(await deliverRandomProductTip("am"), {
    key: "only",
    title: "title",
    body: "body",
    action: "action",
  });
  assert.equal((await deliverRandomProductTip("am"))?.key, "only");
});

test("random selection can choose either end of the active bank", async () => {
  const { deliverRandomProductTip } = await import("./delivery");
  await prisma.productTip.createMany({
    data: [
      { key: "first", locale: "ru", title: "x", body: "x", action: "x" },
      { key: "second", locale: "ru", title: "x", body: "x", action: "x" },
    ],
  });
  const random = mock.method(Math, "random", () => 0);
  try {
    const first = await deliverRandomProductTip("ru");
    random.mock.mockImplementation(() => 0.999);
    const last = await deliverRandomProductTip("ru");
    assert.deepEqual(
      new Set([first?.key, last?.key]),
      new Set(["first", "second"]),
    );
  } finally {
    random.mock.restore();
  }
});
