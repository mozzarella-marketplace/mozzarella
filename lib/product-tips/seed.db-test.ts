import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { PrismaPg } from "@prisma/adapter-pg";
import { env } from "@/lib/config/env";
import { PrismaClient } from "@/lib/generated/prisma/client";
import { seedProductTips } from "@/prisma/seed-product-tips";

const prisma = new PrismaClient({
  adapter: new PrismaPg(
    { connectionString: env.DATABASE_URL, max: 1 },
    { schema: "pg_temp" },
  ),
});
const tip = (key: string) => ({
  key,
  title: key,
  body: "body",
  action: "action",
});

before(async () => {
  await prisma.$executeRaw`
    CREATE TEMP TABLE "product_tips" (
      "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      "key" TEXT NOT NULL, "locale" TEXT NOT NULL, "title" TEXT NOT NULL,
      "body" TEXT NOT NULL, "action" TEXT NOT NULL,
      "is_active" BOOLEAN NOT NULL DEFAULT true,
      "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE ("locale", "key")
    )
  `;
});

after(async () => {
  await prisma.$disconnect();
});

test("reseeding preserves tip identity and activation while updating content", async () => {
  await seedProductTips(prisma, "he", [tip("a"), tip("b")]);
  const original = await prisma.productTip.update({
    where: { locale_key: { locale: "he", key: "a" } },
    data: { isActive: false },
  });
  await prisma.productTip.create({
    data: { ...tip("unseeded"), locale: "he", isActive: false },
  });
  await seedProductTips(prisma, "he", [
    tip("b"),
    { ...tip("a"), title: "updated" },
    tip("c"),
  ]);
  const updated = await prisma.productTip.findUniqueOrThrow({
    where: { locale_key: { locale: "he", key: "a" } },
  });
  assert.equal(updated.id, original.id);
  assert.equal(updated.isActive, false);
  assert.equal(updated.title, "updated");
  assert.equal(await prisma.productTip.count(), 4);
  assert.equal(
    (
      await prisma.productTip.findUniqueOrThrow({
        where: { locale_key: { locale: "he", key: "unseeded" } },
      })
    ).isActive,
    false,
  );
});

test("duplicate keys are rejected without changing the bank", async () => {
  const before = await prisma.productTip.count();
  await assert.rejects(
    seedProductTips(prisma, "he", [tip("a"), tip("a")]),
    /distinct/,
  );
  assert.equal(await prisma.productTip.count(), before);
});
