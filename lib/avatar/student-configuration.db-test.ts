import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { after, test } from "node:test";
import { PrismaPg } from "@prisma/adapter-pg";
import { env } from "@/lib/config/env";
import { PrismaClient } from "@/lib/generated/prisma/client";
import { avatarConfigurationSchema } from "./configuration";
import { defaultAvatarConfiguration } from "./defaults";
import { getStudentAvatarConfiguration } from "./student-configuration";
import { purchaseShopItem } from "@/lib/shop/purchase";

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
  const shopMigration = await readFile(
    new URL(
      "../../prisma/migrations/20261208230000_add_shop_ownership/migration.sql",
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
        "school_code" TEXT,
        "personal_code" TEXT NOT NULL,
        "role" TEXT NOT NULL DEFAULT 'student',
        "coins" INTEGER NOT NULL DEFAULT 0,
        "has_seen_intro" BOOLEAN NOT NULL DEFAULT false,
        "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
      ) ON COMMIT DROP
    `;
    await transaction.$executeRaw`
      INSERT INTO "users" ("id", "keycloak_user_id", "school_code", "personal_code", "coins")
      VALUES ('legacy', 'legacy-subject', 'ABCD', '0001', 42)
    `;
    await transaction.$executeRawUnsafe(migration);
    await transaction.$executeRawUnsafe(smileDefaultMigration);
    await transaction.$executeRawUnsafe(darkModeMigration);
    await transaction.$executeRawUnsafe(appearanceMigration);
    await transaction.$executeRaw`
      INSERT INTO "users" ("id", "keycloak_user_id", "school_code", "personal_code", "coins", "appearance", "avatar_configuration")
      VALUES ('equipped', 'equipped-subject', 'ABCD', '0003', 1024, 'dark',
        '{"body":"pizza","eyes":"bright","mouth":"smile","accessories":["earrings"]}'::jsonb)
    `;
    await transaction.$executeRawUnsafe(shopMigration);

    const equipped = await transaction.user.findUniqueOrThrow({
      where: { id: "equipped" },
    });
    assert.deepEqual(equipped.ownedShopItems, ["pizza", "earrings", "dark"]);
    assert.deepEqual(await purchaseShopItem(transaction, equipped.id, "dark"), {
      balance: 1024,
      owned: true,
    });

    const legacy = await transaction.user.findUniqueOrThrow({
      where: { id: "legacy" },
    });
    assert.deepEqual(legacy.avatarConfiguration, defaultAvatarConfiguration);
    assert.equal(legacy.coins, 42);
    assert.deepEqual(legacy.ownedShopItems, []);
    assert.equal(legacy.appearance, "default");
    assert.equal(legacy.keycloakUserId, "legacy-subject");
    assert.equal(legacy.schoolCode, "ABCD");
    assert.equal(legacy.personalCode, "0001");

    await transaction.$executeRaw`
      INSERT INTO "users" ("id", "keycloak_user_id", "school_code", "personal_code")
      VALUES ('new-student', 'new-subject', 'ABCD', '0002')
    `;
    const onboarded = await transaction.user.findUniqueOrThrow({
      where: { id: "new-student" },
    });
    assert.deepEqual(onboarded.avatarConfiguration, defaultAvatarConfiguration);
    assert.deepEqual(onboarded.ownedShopItems, []);
    assert.equal(onboarded.role, "student");
    await transaction.user.update({
      where: { id: onboarded.id },
      data: { coins: 640 },
    });
    assert.deepEqual(
      await purchaseShopItem(transaction, onboarded.id, "pizza"),
      { balance: 128, owned: true },
    );
    assert.deepEqual(
      await purchaseShopItem(transaction, onboarded.id, "pizza"),
      { balance: 128, owned: true },
    );
    assert.deepEqual(
      await purchaseShopItem(transaction, onboarded.id, "dark"),
      { balance: 128, owned: false },
    );
    assert.deepEqual(
      await purchaseShopItem(transaction, onboarded.id, "earrings"),
      { balance: 0, owned: true },
    );
    assert.deepEqual(
      await purchaseShopItem(transaction, onboarded.id, "mustache"),
      { balance: 0, owned: false },
    );
    await transaction.user.update({
      where: { id: onboarded.id },
      data: { coins: 64 },
    });
    assert.deepEqual(
      await purchaseShopItem(transaction, onboarded.id, "mustache"),
      { balance: 0, owned: true },
    );
    assert.deepEqual(
      await purchaseShopItem(transaction, onboarded.id, "mustache"),
      { balance: 0, owned: true },
    );
    assert.deepEqual(
      (
        await transaction.user.findUniqueOrThrow({
          where: { id: onboarded.id },
        })
      ).ownedShopItems,
      ["pizza", "earrings", "mustache"],
    );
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
