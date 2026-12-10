import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { PrismaPg } from "@prisma/adapter-pg";
import { env } from "@/lib/config/env";
import { PrismaClient } from "@/lib/generated/prisma/client";

test("creation timestamp migrations preserve data and backfill unknown dates", async () => {
  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: env.DATABASE_URL }),
  });
  const migration = await readFile(
    "prisma/migrations/20261210130000_add_creation_timestamps/migration.sql",
    "utf8",
  );
  const removalMigration = await readFile(
    "prisma/migrations/20261210160000_remove_unused_creation_timestamps/migration.sql",
    "utf8",
  );
  const requiredMigration = await readFile(
    "prisma/migrations/20261210170000_require_creation_timestamps/migration.sql",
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
      await transaction.$executeRawUnsafe(removalMigration);
      for (const table of ["tags", "customer_tags", "account_provisionings"]) {
        const rows = await transaction.$queryRawUnsafe<{ id: string }[]>(
          `SELECT "id" FROM "${table}" ORDER BY "id"`,
        );
        assert.deepEqual(
          rows.map(({ id }) => id),
          ["legacy", "new"],
          table,
        );
        const columns = await transaction.$queryRawUnsafe<{ name: string }[]>(
          `SELECT attname AS name FROM pg_attribute WHERE attrelid = 'pg_temp."${table}"'::regclass AND attname = 'created_at' AND NOT attisdropped`,
        );
        assert.deepEqual(columns, [], table);
      }
      const retainedTables = ["users", "Session", "schools"];
      const timestamps = new Map<string, number>();
      for (const table of retainedTables) {
        const rows = await transaction.$queryRawUnsafe<
          { id: string; created_at: Date | null }[]
        >(`SELECT "id", "created_at" FROM "${table}" ORDER BY "id"`);
        assert.equal(rows[0].created_at, null, table);
        assert.ok(rows[1].created_at instanceof Date, table);
        timestamps.set(table, rows[1].created_at.getTime());
      }
      await transaction.$executeRawUnsafe(requiredMigration);
      for (const table of retainedTables) {
        await transaction.$executeRawUnsafe(
          `INSERT INTO "${table}" ("id") VALUES ('later')`,
        );
        const rows = await transaction.$queryRawUnsafe<
          { id: string; created_at: Date }[]
        >(`SELECT "id", "created_at" FROM "${table}" ORDER BY "id"`);
        assert.ok(rows[0].created_at instanceof Date, table);
        assert.equal(
          rows[1].created_at.toISOString(),
          "1970-01-01T00:00:00.000Z",
          table,
        );
        assert.equal(
          rows[2].created_at.getTime(),
          timestamps.get(table),
          table,
        );
        const columns = await transaction.$queryRawUnsafe<
          { required: boolean }[]
        >(
          `SELECT attnotnull AS required FROM pg_attribute WHERE attrelid = 'pg_temp."${table}"'::regclass AND attname = 'created_at' AND NOT attisdropped`,
        );
        assert.equal(columns[0].required, true, table);
      }
    });
  } finally {
    await prisma.$disconnect();
  }
});
