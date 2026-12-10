UPDATE "users" SET "created_at" = TIMESTAMP '1970-01-01 00:00:00' WHERE "created_at" IS NULL;
UPDATE "Session" SET "created_at" = TIMESTAMP '1970-01-01 00:00:00' WHERE "created_at" IS NULL;
UPDATE "schools" SET "created_at" = TIMESTAMP '1970-01-01 00:00:00' WHERE "created_at" IS NULL;

ALTER TABLE "users" ALTER COLUMN "created_at" SET NOT NULL;
ALTER TABLE "Session" ALTER COLUMN "created_at" SET NOT NULL;
ALTER TABLE "schools" ALTER COLUMN "created_at" SET NOT NULL;
