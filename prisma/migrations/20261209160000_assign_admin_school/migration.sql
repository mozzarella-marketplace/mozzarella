BEGIN;

ALTER TABLE "schools" DROP CONSTRAINT "schools_reserved_code_check";
ALTER TABLE "users" DROP CONSTRAINT "users_role_school_membership_check";

INSERT INTO "schools" ("id", "school_code", "name", "city")
VALUES (gen_random_uuid()::text, 'AD00', 'ניהול הפלטפורמה', '');

UPDATE "users"
SET "school_code" = 'AD00'
WHERE "role" = 'admin' AND "school_code" IS NULL;

ALTER TABLE "users" ALTER COLUMN "school_code" SET NOT NULL;
ALTER TABLE "users"
  ADD CONSTRAINT "users_role_school_membership_check"
  CHECK (
    ("role" = 'admin' AND "school_code" = 'AD00')
    OR ("role" IN ('student', 'teacher') AND upper("school_code") <> 'AD00')
  );

COMMIT;
