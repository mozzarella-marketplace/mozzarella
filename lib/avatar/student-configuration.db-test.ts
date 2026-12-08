import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { after, test } from "node:test";
import { PrismaPg } from "@prisma/adapter-pg";
import { env } from "@/lib/config/env";
import { PrismaClient } from "@/lib/generated/prisma/client";
import { avatarConfigurationSchema } from "./configuration";
import { defaultAvatarConfiguration } from "./defaults";
import { getStudentAvatarConfiguration } from "./student-configuration";

const prisma = new PrismaClient({
  adapter: new PrismaPg(
    { connectionString: env.DATABASE_URL },
    { schema: "pg_temp" },
  ),
});

after(async () => {
  await prisma.$disconnect();
});

test("migrations backfill legacy students and provisioning persists replaceable defaults", async () => {
  const migration = await readFile(
    new URL(
      "../../prisma/migrations/20261207090000_add_student_avatar/migration.sql",
      import.meta.url,
    ),
    "utf8",
  );
  const smileDefaultMigration = await readFile(
    new URL(
      "../../prisma/migrations/20261207130000_smile_default_avatar/migration.sql",
      import.meta.url,
    ),
    "utf8",
  );
  const darkModeMigration = await readFile(
    new URL(
      "../../prisma/migrations/20261208210000_add_student_dark_mode/migration.sql",
      import.meta.url,
    ),
    "utf8",
  );
  const appearanceMigration = await readFile(
    new URL(
      "../../prisma/migrations/20261208220000_generalize_student_appearance/migration.sql",
      import.meta.url,
    ),
    "utf8",
  );

  await prisma.$transaction(async (transaction) => {
    // Both ORM queries and migration SQL target this connection's temporary table.
    await transaction.$executeRaw`
      CREATE TEMP TABLE "users" (
        "id" TEXT PRIMARY KEY,
        "keycloak_user_id" TEXT NOT NULL UNIQUE,
        "class_id" TEXT NOT NULL,
        "user_id" TEXT NOT NULL,
        "coins" INTEGER NOT NULL DEFAULT 0
      ) ON COMMIT DROP
    `;
    await transaction.$executeRaw`
      INSERT INTO "users" ("id", "keycloak_user_id", "class_id", "user_id", "coins")
      VALUES ('legacy', 'legacy-subject', 'ABCD', '0001', 42)
    `;
    await transaction.$executeRawUnsafe(migration);
    await transaction.$executeRawUnsafe(smileDefaultMigration);
    await transaction.$executeRawUnsafe(darkModeMigration);
    await transaction.$executeRawUnsafe(appearanceMigration);

    const legacy = await transaction.user.findUniqueOrThrow({
      where: { id: "legacy" },
    });
    assert.deepEqual(legacy.avatarConfiguration, defaultAvatarConfiguration);
    assert.equal(legacy.coins, 42);
    assert.equal(legacy.appearance, "default");
    assert.equal(legacy.keycloakUserId, "legacy-subject");
    assert.equal(legacy.classId, "ABCD");
    assert.equal(legacy.userId, "0001");

    const onboarded = await transaction.user.create({
      data: {
        id: "new-student",
        keycloakUserId: "new-subject",
        classId: "ABCD",
        userId: "0002",
      },
    });
    assert.deepEqual(onboarded.avatarConfiguration, defaultAvatarConfiguration);
    assert.equal(
      avatarConfigurationSchema.safeParse(onboarded.avatarConfiguration)
        .success,
      true,
    );

    const customized = avatarConfigurationSchema.parse({
      ...defaultAvatarConfiguration,
      body: "tomato",
      eyes: "relaxed",
      accessories: ["headphones"],
    });
    await transaction.user.update({
      where: { id: onboarded.id },
      data: { avatarConfiguration: customized, appearance: "dark" },
    });

    for (let login = 0; login < 2; login += 1) {
      const loaded = await transaction.user.findUniqueOrThrow({
        where: { keycloakUserId: "new-subject" },
        select: { avatarConfiguration: true, appearance: true },
      });
      assert.deepEqual(
        getStudentAvatarConfiguration(loaded.avatarConfiguration),
        customized,
      );
      assert.equal(loaded.appearance, "dark");
    }
    assert.deepEqual(
      (
        await transaction.user.findUniqueOrThrow({
          where: { id: legacy.id },
        })
      ).avatarConfiguration,
      defaultAvatarConfiguration,
    );
    assert.equal(
      (await transaction.user.findUniqueOrThrow({ where: { id: legacy.id } }))
        .appearance,
      "default",
    );
  });
});
