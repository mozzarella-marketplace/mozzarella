import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { after, test } from "node:test";
import { PrismaPg } from "@prisma/adapter-pg";
import { env } from "@/lib/config/env";
import { PrismaClient } from "@/lib/generated/prisma/client";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: env.DATABASE_URL, max: 1 }),
});

after(async () => {
  await prisma.$disconnect();
});

test("the provisioning migration preserves pending teachers and permits students", async () => {
  await prisma.$executeRaw`CREATE TEMP TABLE "schools" ("school_code" TEXT PRIMARY KEY)`;
  await prisma.$executeRaw`CREATE TYPE pg_temp."UserRole" AS ENUM ('student', 'teacher', 'admin')`;
  await prisma.$executeRaw`
    CREATE TEMP TABLE "teacher_provisionings" (
      "id" UUID NOT NULL,
      "school_code" TEXT NOT NULL,
      "personal_code" TEXT NOT NULL,
      CONSTRAINT "teacher_provisionings_pkey" PRIMARY KEY ("id"),
      CONSTRAINT "teacher_provisionings_school_code_fkey"
        FOREIGN KEY ("school_code") REFERENCES "schools"("school_code")
        ON DELETE RESTRICT ON UPDATE CASCADE
    )
  `;
  await prisma.$executeRaw`CREATE UNIQUE INDEX "teacher_provisionings_school_code_personal_code_key" ON "teacher_provisionings"("school_code", "personal_code")`;
  await prisma.$executeRaw`INSERT INTO "schools" VALUES ('B001')`;
  await prisma.$executeRaw`
    INSERT INTO "teacher_provisionings" VALUES
      ('389ef648-9677-4c50-9bb6-e960e33fcd91', 'B001', '1001')
  `;
  const migration = await readFile(
    "prisma/migrations/20261209130000_generalize_account_provisioning/migration.sql",
    "utf8",
  );
  for (const statement of migration
    .split(";")
    .map((part) => part.trim())
    .filter(Boolean)) {
    await prisma.$executeRawUnsafe(statement);
  }
  const existing = await prisma.$queryRaw<
    { role: string; personal_code: string }[]
  >`
    SELECT role::text, personal_code FROM "account_provisionings"
  `;
  assert.deepEqual(existing, [{ role: "teacher", personal_code: "1001" }]);
  await prisma.$executeRaw`
    INSERT INTO "account_provisionings" ("id", "school_code", "personal_code", "role")
    VALUES ('389ef648-9677-4c50-9bb6-e960e33fcd92', 'B001', '1002', 'student')
  `;
  await assert.rejects(prisma.$executeRaw`
    INSERT INTO "account_provisionings" ("id", "school_code", "personal_code", "role")
    VALUES ('389ef648-9677-4c50-9bb6-e960e33fcd93', 'B001', '1003', 'admin')
  `);
});
