import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, test } from "node:test";
import { PrismaPg } from "@prisma/adapter-pg";
import { env } from "@/lib/config/env";
import { Prisma, PrismaClient } from "@/lib/generated/prisma/client";
import {
  createSchool,
  createSchoolAccount,
  updateSchoolDetails,
} from "./provisioning";
import { removeSchoolAccount } from "./manage-account";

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
      "school_code" TEXT NOT NULL UNIQUE,
      "name" TEXT NOT NULL,
      "city" TEXT NOT NULL,
      "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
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
      "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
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
  await prisma.$executeRaw`CREATE TEMP TABLE "Session" (
    "id" TEXT PRIMARY KEY, "userId" TEXT NOT NULL REFERENCES "users"("id"),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`;
  await prisma.$executeRaw`CREATE TEMP TABLE "ConversationMessage" (
    "id" TEXT PRIMARY KEY, "sessionId" TEXT NOT NULL REFERENCES "Session"("id")
  )`;
  await prisma.$executeRaw`CREATE TEMP TABLE "CodeVersion" (
    "id" TEXT PRIMARY KEY, "sessionId" TEXT NOT NULL REFERENCES "Session"("id")
  )`;
  await prisma.$executeRaw`CREATE TEMP TABLE "UserStory" (
    "id" TEXT PRIMARY KEY, "sessionId" TEXT NOT NULL REFERENCES "Session"("id")
  )`;
  await prisma.$executeRaw`CREATE TEMP TABLE "product_tip_progress" (
    "user_id" TEXT NOT NULL REFERENCES "users"("id"), "locale" TEXT NOT NULL DEFAULT 'he',
    "created_at" TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY ("user_id", "locale")
  )`;
});

after(async () => {
  await prisma.$disconnect();
});

const createTestSchool = (schoolCode: string) =>
  createSchool(
    prisma,
    {
      requestId: randomUUID(),
      name: `School ${schoolCode}`,
      city: "Test city",
    },
    () => schoolCode,
  );

test("school accounts are ordered newest first within each role", async () => {
  await createTestSchool("C004");
  const accounts = [
    {
      personalCode: "0001",
      role: "student",
      createdAt: new Date("1970-01-01"),
    },
    {
      personalCode: "0002",
      role: "student",
      createdAt: new Date("2025-01-01"),
    },
    {
      personalCode: "0004",
      role: "student",
      createdAt: new Date("2026-01-01"),
    },
    {
      personalCode: "0003",
      role: "student",
      createdAt: new Date("2026-01-01"),
    },
    {
      personalCode: "0005",
      role: "teacher",
      createdAt: new Date("1970-01-01"),
    },
    {
      personalCode: "0006",
      role: "teacher",
      createdAt: new Date("2026-01-01"),
    },
  ] as const;
  for (const account of accounts) {
    await prisma.user.create({
      data: {
        ...account,
        schoolCode: "C004",
        keycloakUserId: randomUUID(),
      },
    });
  }
  globalThis.prismaClient = prisma;
  const { getManagedSchool } = await import("./get-managed-school");
  const school = await getManagedSchool("C004");
  assert.deepEqual(
    school?.accounts.map((account) => account.personalCode),
    ["0006", "0005", "0003", "0004", "0002", "0001"],
  );
});

test("account removal is school-scoped and never deletes platform admins", async () => {
  await createTestSchool("C001");
  await createTestSchool("C002");
  const account = await createSchoolAccount(
    prisma,
    { requestId: randomUUID(), schoolCode: "C001", role: "student" },
    async () => ({ kind: "ready", subject: randomUUID() }),
  );
  let identityCalls = 0;
  const removeIdentity = async () => {
    identityCalls++;
  };
  await assert.rejects(
    removeSchoolAccount(
      prisma,
      {
        schoolCode: "C002",
        accountId: account.id,
      },
      removeIdentity,
    ),
    { status: 404 },
  );
  await assert.rejects(
    removeSchoolAccount(
      prisma,
      {
        schoolCode: "AD00",
        accountId: account.id,
      },
      removeIdentity,
    ),
    { status: 404 },
  );
  const admin = await prisma.user.create({
    data: {
      schoolCode: "C001",
      personalCode: "FFFF",
      keycloakUserId: randomUUID(),
      role: "admin",
    },
  });
  await assert.rejects(
    removeSchoolAccount(
      prisma,
      {
        schoolCode: "C001",
        accountId: admin.id,
      },
      removeIdentity,
    ),
    { status: 404 },
  );
  assert.equal(identityCalls, 0);
  assert.equal(
    await prisma.user.count({ where: { id: { in: [account.id, admin.id] } } }),
    2,
  );
});

test("permanent removal revokes identity before removing only that user's learning history", async () => {
  await createTestSchool("C003");
  const account = await createSchoolAccount(
    prisma,
    { requestId: randomUUID(), schoolCode: "C003", role: "student" },
    async () => ({ kind: "ready", subject: randomUUID() }),
  );
  const other = await createSchoolAccount(
    prisma,
    { requestId: randomUUID(), schoolCode: "C003", role: "teacher" },
    async () => ({ kind: "ready", subject: randomUUID() }),
  );
  const sessionId = randomUUID();
  await prisma.$executeRaw`INSERT INTO "Session" ("id", "userId") VALUES (${sessionId}, ${account.id})`;
  await prisma.$executeRaw`INSERT INTO "ConversationMessage" ("id", "sessionId") VALUES (${randomUUID()}, ${sessionId})`;
  await prisma.$executeRaw`INSERT INTO "CodeVersion" ("id", "sessionId") VALUES (${randomUUID()}, ${sessionId})`;
  await prisma.$executeRaw`INSERT INTO "UserStory" ("id", "sessionId") VALUES (${randomUUID()}, ${sessionId})`;
  await prisma.$executeRaw`INSERT INTO "product_tip_progress" ("user_id") VALUES (${account.id})`;
  const input = { schoolCode: "C003", accountId: account.id };
  let identityCalls = 0;
  await assert.rejects(
    removeSchoolAccount(prisma, { ...input, schoolCode: "C002" }, async () => {
      identityCalls++;
    }),
    { status: 404 },
  );
  assert.equal(identityCalls, 0);
  await assert.rejects(
    removeSchoolAccount(prisma, input, async () => {
      throw new Error("Identity service unavailable");
    }),
  );
  assert.equal(await prisma.user.count({ where: { id: account.id } }), 1);
  assert.equal(
    await prisma.session.count({ where: { userId: account.id } }),
    1,
  );
  await removeSchoolAccount(prisma, input, async (subject) => {
    const stored = await prisma.user.findUniqueOrThrow({
      where: { id: account.id },
    });
    assert.equal(subject, stored.keycloakUserId);
  });
  assert.equal(await prisma.user.count({ where: { id: account.id } }), 0);
  assert.equal(
    await prisma.session.count({ where: { userId: account.id } }),
    0,
  );
  assert.equal(await prisma.conversationMessage.count(), 0);
  assert.equal(await prisma.codeVersion.count(), 0);
  assert.equal(await prisma.userStory.count(), 0);
  assert.equal(await prisma.productTipProgress.count(), 0);
  assert.equal(await prisma.user.count({ where: { id: other.id } }), 1);
});

test("school creation skips reserved and duplicate codes and preserves request identity", async () => {
  await createTestSchool("B001");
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
  const schoolInput = {
    requestId: randomUUID(),
    name: "School B002",
    city: "Test city",
  };
  const created = await createSchool(
    schoolFixture,
    schoolInput,
    () => candidates.shift()!,
  );
  assert.equal(created.schoolCode, "B002");
  assert.deepEqual(
    await createSchool(schoolFixture, schoolInput, () => {
      throw new Error("retry must not generate a new code");
    }),
    created,
  );
  await assert.rejects(
    createSchool(schoolFixture, { ...schoolInput, city: "Other city" }),
    { status: 409 },
  );
});

test("school details can be edited and unknown schools return not found", async () => {
  const school = await createTestSchool("B009");
  const updated = await updateSchoolDetails(prisma, {
    schoolCode: school.schoolCode,
    name: "Updated school",
    city: "Haifa",
  });
  assert.equal(updated.name, "Updated school");
  assert.equal(updated.city, "Haifa");
  await assert.rejects(
    updateSchoolDetails(prisma, {
      schoolCode: "B999",
      name: "Missing school",
      city: "Haifa",
    }),
    { status: 404 },
  );
});

test("the reserved admin school cannot be managed as a regular school", async () => {
  await assert.rejects(
    updateSchoolDetails(prisma, {
      schoolCode: "AD00",
      name: "School",
      city: "City",
    }),
    { status: 404 },
  );
  await assert.rejects(
    createSchoolAccount(
      prisma,
      { requestId: randomUUID(), schoolCode: "AD00", role: "student" },
      async () => {
        throw new Error("reserved school must not provision an account");
      },
    ),
    { status: 404 },
  );
});

test("teacher reservations survive external failure and concurrent retries map one account", async () => {
  const school = await createTestSchool("B003");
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
  const otherSchool = await createTestSchool("B008");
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
  const school = await createTestSchool("B004");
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
  const school = await createTestSchool("B005");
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
  const school = await createTestSchool("B006");
  const otherSchool = await createTestSchool("B007");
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
