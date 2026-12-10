import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { PrismaPg } from "@prisma/adapter-pg";
import { env } from "@/lib/config/env";
import { PrismaClient } from "@/lib/generated/prisma/client";

test("creation timestamp migration preserves unknown dates and timestamps new records", async () => {
  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: env.DATABASE_URL }),
  });
  const migration = await readFile(
    "prisma/migrations/20261210130000_add_creation_timestamps/migration.sql",
    "utf8",
  );
  const tables = [
    "tags",
    "customer_tags",
    "users",
    "Session",
    "schools",
    "account_provisionings",
    "product_tip_progress",
  ];
  try {
    await prisma.$transaction(async (transaction) => {
      for (const table of tables) {
        await transaction.$executeRawUnsafe(
          `CREATE TEMP TABLE "${table}" ("id" TEXT PRIMARY KEY) ON COMMIT DROP`,
        );
        await transaction.$executeRawUnsafe(
          `INSERT INTO "${table}" ("id") VALUES ('legacy')`,
        );
      }
      await transaction.$executeRawUnsafe(migration);
      for (const table of tables) {
        await transaction.$executeRawUnsafe(
          `INSERT INTO "${table}" ("id") VALUES ('new')`,
        );
        const rows = await transaction.$queryRawUnsafe<
          { id: string; created_at: Date | null }[]
        >(`SELECT "id", "created_at" FROM "${table}" ORDER BY "id"`);
        assert.equal(rows[0].created_at, null, table);
        assert.ok(rows[1].created_at instanceof Date, table);
      }
    });
  } finally {
    await prisma.$disconnect();
  }
});
