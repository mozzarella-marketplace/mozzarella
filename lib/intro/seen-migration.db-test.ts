import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { PrismaPg } from "@prisma/adapter-pg";
import { env } from "@/lib/config/env";
import { PrismaClient } from "@/lib/generated/prisma/client";

test("intro migration preserves users and tracks seen state per account", async () => {
  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: env.DATABASE_URL }),
  });
  try {
    const migration = await readFile(
      "prisma/migrations/20261216120000_add_intro_seen/migration.sql",
      "utf8",
    );
    await prisma.$transaction(async (transaction) => {
      await transaction.$executeRaw`
        CREATE TEMP TABLE "users" ("id" TEXT PRIMARY KEY) ON COMMIT DROP
      `;
      await transaction.$executeRaw`INSERT INTO "users" VALUES ('first'), ('second')`;
      await transaction.$executeRawUnsafe(migration);
      await transaction.$executeRaw`
        UPDATE "users" SET "has_seen_intro" = true WHERE "id" = 'first'
      `;
      await transaction.$executeRaw`INSERT INTO "users" ("id") VALUES ('new')`;
      const users = await transaction.$queryRaw<
        { id: string; has_seen_intro: boolean }[]
      >`SELECT "id", "has_seen_intro" FROM "users" ORDER BY "id"`;
      assert.deepEqual(users, [
        { id: "first", has_seen_intro: true },
        { id: "new", has_seen_intro: false },
        { id: "second", has_seen_intro: false },
      ]);
    });
  } finally {
    await prisma.$disconnect();
  }
});
