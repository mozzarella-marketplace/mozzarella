import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, test } from "node:test";
import { PrismaPg } from "@prisma/adapter-pg";
import { env } from "@/lib/config/env";
import { Prisma, PrismaClient } from "@/lib/generated/prisma/client";
import { createSchool, createSchoolAccount } from "./provisioning";

const prisma = new PrismaClient({
  adapter: new PrismaPg(
    { connectionString: env.DATABASE_URL, max: 1 },
    { schema: "pg_temp" },
  ),
});

before(async () => {
  await prisma.$executeRaw`
    CREATE TEMP TABLE "schools" (
      "id" TEXT PRIMARY KEY,
      "school_code" TEXT NOT NULL UNIQUE
    )
  `;
  await prisma.$executeRaw`CREATE TYPE pg_temp."UserRole" AS ENUM ('student', 'teacher', 'admin')`;
  await prisma.$executeRaw`
    CREATE TEMP TABLE "users" (
      "id" TEXT PRIMARY KEY,
      "keycloak_user_id" TEXT NOT NULL UNIQUE,
      "school_code" TEXT REFERENCES "schools"("school_code"),
      "personal_code" TEXT NOT NULL,
      "role" "UserRole" NOT NULL DEFAULT 'student',
      "coins" INTEGER NOT NULL DEFAULT 0,
      "appearance" TEXT NOT NULL DEFAULT 'default',
      "avatar_configuration" JSONB NOT NULL DEFAULT '{}',
      "owned_shop_items" TEXT[] NOT NULL DEFAULT '{}',
      UNIQUE ("school_code", "personal_code")
    )
  `;
  await prisma.$executeRaw`
    CREATE TEMP TABLE "account_provisionings" (
      "id" UUID PRIMARY KEY,
      "school_code" TEXT NOT NULL REFERENCES "schools"("school_code"),
      "personal_code" TEXT NOT NULL,
      "role" "UserRole" NOT NULL,
      UNIQUE ("school_code", "personal_code")
    )
  `;
});

after(async () => {
  await prisma.$disconnect();
});

test("school creation skips reserved and duplicate codes and preserves request identity", async () => {
  await createSchool(prisma, randomUUID(), () => "B001");
  // A real unique violation discards the connection holding the temporary tables.
  const schoolFixture = prisma.$extends({
    query: {
      school: {
        create: ({ args, query }) => {
          if (args.data.schoolCode === "B001") {
            throw new Prisma.PrismaClientKnownRequestError(
              "Duplicate school code",
              {
                code: "P2002",
                clientVersion: Prisma.prismaVersion.client,
              },
            );
          }
          return query(args);
        },
      },
    },
  });
  const candidates = ["AD00", "B001", "B002"];
  const requestId = randomUUID();
  const created = await createSchool(
    schoolFixture,
    requestId,
    () => candidates.shift()!,
  );
  assert.equal(created.schoolCode, "B002");
  assert.deepEqual(
    await createSchool(schoolFixture, requestId, () => {
      throw new Error("retry must not generate a new code");
    }),
    created,
  );
});

test("teacher reservations survive external failure and concurrent retries map one account", async () => {
  const school = await createSchool(prisma, randomUUID(), () => "B003");
  await prisma.user.create({
    data: {
      keycloakUserId: randomUUID(),
      schoolCode: school.schoolCode,
      personalCode: "1001",
    },
  });
  const input = {
    requestId: randomUUID(),
    schoolCode: school.schoolCode,
    role: "teacher" as const,
  };
  const candidates = ["1001", "1002"];
  await assert.rejects(
    createSchoolAccount(
      prisma,
      input,
      async () => {
        throw new Error("external timeout");
      },
      () => candidates.shift()!,
    ),
  );
  const pending = await prisma.accountProvisioning.findUniqueOrThrow({
    where: { id: input.requestId },
  });
  assert.equal(pending.personalCode, "1002");
  const ensureAccount = async (identity: {
    requestId: string;
    personalCode: string;
  }) => {
    assert.equal(identity.personalCode, "1002");
    return { kind: "ready", subject: "teacher-retry-subject" } as const;
  };
  const results = await Promise.all([
    createSchoolAccount(prisma, input, ensureAccount),
    createSchoolAccount(prisma, input, ensureAccount),
  ]);
  assert.deepEqual(results[0], results[1]);
  assert.equal(results[0].role, "teacher");
  assert.equal(
    await prisma.accountProvisioning.count({ where: { id: input.requestId } }),
    0,
  );
  assert.equal(await prisma.user.count({ where: { id: input.requestId } }), 1);
  const otherSchool = await createSchool(prisma, randomUUID(), () => "B008");
  await assert.rejects(
    createSchoolAccount(
      prisma,
      { ...input, schoolCode: otherSchool.schoolCode },
      ensureAccount,
    ),
    { status: 409 },
  );
});

test("Keycloak username conflicts generate another code without adopting the existing account", async () => {
  const school = await createSchool(prisma, randomUUID(), () => "B004");
  const input = {
    requestId: randomUUID(),
    schoolCode: school.schoolCode,
    role: "teacher" as const,
  };
  const candidates = ["2001", "2002"];
  const teacher = await createSchoolAccount(
    prisma,
    input,
    async ({ personalCode }) =>
      personalCode === "2001"
        ? { kind: "collision" }
        : { kind: "ready", subject: "teacher-new-subject" },
    () => candidates.shift()!,
  );
  assert.equal(teacher.personalCode, "2002");
  assert.equal(
    await prisma.accountProvisioning.count({ where: { id: input.requestId } }),
    0,
  );
});

test("database completion failures retain the reservation for retry without another Keycloak account", async () => {
  const school = await createSchool(prisma, randomUUID(), () => "B005");
  await prisma.user.create({
    data: {
      keycloakUserId: "occupied-subject",
      schoolCode: school.schoolCode,
      personalCode: "3001",
    },
  });
  const input = {
    requestId: randomUUID(),
    schoolCode: school.schoolCode,
    role: "teacher" as const,
  };
  await assert.rejects(
    createSchoolAccount(
      prisma,
      input,
      async () => ({
        kind: "ready",
        subject: "occupied-subject",
      }),
      () => "3002",
    ),
  );
  const pending = await prisma.accountProvisioning.findUniqueOrThrow({
    where: { id: input.requestId },
  });
  assert.equal(pending.personalCode, "3002");
  const teacher = await createSchoolAccount(prisma, input, async () => ({
    kind: "ready",
    subject: "verified-subject",
  }));
  assert.equal(teacher.personalCode, pending.personalCode);
});

test("student and teacher reservations share code uniqueness and cannot be resumed as another role or school", async () => {
  const school = await createSchool(prisma, randomUUID(), () => "B006");
  const otherSchool = await createSchool(prisma, randomUUID(), () => "B007");
  const student = {
    requestId: randomUUID(),
    schoolCode: school.schoolCode,
    role: "student" as const,
  };
  await assert.rejects(
    createSchoolAccount(
      prisma,
      student,
      async () => {
        throw new Error("temporary failure");
      },
      () => "4001",
    ),
  );
  const teacher = {
    requestId: randomUUID(),
    schoolCode: school.schoolCode,
    role: "teacher" as const,
  };
  const candidates = ["4001", "4002"];
  const createdTeacher = await createSchoolAccount(
    prisma,
    teacher,
    async () => ({
      kind: "ready",
      subject: "teacher-distinct",
    }),
    () => candidates.shift()!,
  );
  assert.equal(createdTeacher.personalCode, "4002");
  const ensure = async () =>
    ({ kind: "ready", subject: "student-distinct" }) as const;
  await assert.rejects(
    createSchoolAccount(prisma, { ...student, role: "teacher" }, ensure),
    { status: 409 },
  );
  await assert.rejects(
    createSchoolAccount(
      prisma,
      { ...student, schoolCode: otherSchool.schoolCode },
      ensure,
    ),
    { status: 409 },
  );
  const createdStudent = await createSchoolAccount(prisma, student, ensure);
  assert.equal(createdStudent.personalCode, "4001");
  assert.equal(createdStudent.role, "student");
  assert.deepEqual(
    await createSchoolAccount(prisma, student, ensure),
    createdStudent,
  );
});
