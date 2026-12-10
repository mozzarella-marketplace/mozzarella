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

test("admin school migration preserves users and requires valid membership", async () => {
  await prisma.$executeRaw`
    CREATE TEMP TABLE "schools" (
      "id" TEXT PRIMARY KEY,
      "school_code" TEXT NOT NULL UNIQUE,
      "name" TEXT NOT NULL,
      "city" TEXT NOT NULL,
      CONSTRAINT "schools_reserved_code_check" CHECK (upper("school_code") <> 'AD00')
    )
  `;
  await prisma.$executeRaw`CREATE TYPE pg_temp."UserRole" AS ENUM ('student', 'teacher', 'admin')`;
  await prisma.$executeRaw`
    CREATE TEMP TABLE "users" (
      "id" TEXT PRIMARY KEY,
      "school_code" TEXT REFERENCES "schools"("school_code"),
      "personal_code" TEXT NOT NULL,
      "role" "UserRole" NOT NULL,
      UNIQUE ("school_code", "personal_code"),
      CONSTRAINT "users_role_school_membership_check" CHECK (
        ("role" = 'admin' AND "school_code" IS NULL)
        OR ("role" IN ('student', 'teacher') AND "school_code" IS NOT NULL)
      )
    )
  `;
  await prisma.$executeRaw`INSERT INTO "schools" VALUES ('school', 'B001', 'School', 'City')`;
  await prisma.$executeRaw`
    INSERT INTO "users" VALUES
      ('admin', NULL, '1234', 'admin'),
      ('student', 'B001', '1001', 'student')
  `;

  const migration = await readFile(
    "prisma/migrations/20261209160000_assign_admin_school/migration.sql",
    "utf8",
  );
  for (const statement of migration
    .split(";")
    .map((part) => part.trim())
    .filter(Boolean)) {
    await prisma.$executeRawUnsafe(statement);
  }

  const users = await prisma.$queryRaw<
    { id: string; school_code: string; personal_code: string }[]
  >`SELECT "id", "school_code", "personal_code" FROM "users" ORDER BY "id"`;
  assert.deepEqual(users, [
    { id: "admin", school_code: "AD00", personal_code: "1234" },
    { id: "student", school_code: "B001", personal_code: "1001" },
  ]);
  await prisma.$executeRaw`
    DO $$
    BEGIN
      BEGIN
        INSERT INTO "users" VALUES ('missing-school', NULL, '1003', 'student');
        RAISE EXCEPTION 'A student without a school was accepted';
      EXCEPTION WHEN not_null_violation THEN NULL;
      END;
      BEGIN
        INSERT INTO "users" VALUES ('wrong-school', 'B001', '1004', 'admin');
        RAISE EXCEPTION 'An admin outside AD00 was accepted';
      EXCEPTION WHEN check_violation THEN NULL;
      END;
    END $$
  `;
  await assert.rejects(prisma.$executeRaw`
    INSERT INTO "users" VALUES ('invalid', 'AD00', '1002', 'teacher')
  `);
});
