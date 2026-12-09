DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM "classes"
    WHERE upper("class_id") = 'AD00'
  ) THEN
    RAISE EXCEPTION 'School code AD00 is reserved for platform admin sign-in; resolve this class code before migrating';
  END IF;
END $$;

ALTER TABLE "classes" RENAME TO "schools";
ALTER TABLE "schools" RENAME COLUMN "class_id" TO "school_code";
ALTER TABLE "users" RENAME COLUMN "class_id" TO "school_code";
ALTER TABLE "users" RENAME COLUMN "user_id" TO "personal_code";
ALTER TABLE "users" ALTER COLUMN "school_code" DROP NOT NULL;

ALTER INDEX "classes_class_id_key" RENAME TO "schools_school_code_key";
ALTER INDEX "users_class_id_idx" RENAME TO "users_school_code_idx";
ALTER INDEX "users_class_id_user_id_key"
  RENAME TO "users_school_code_personal_code_key";
ALTER TABLE "users"
  RENAME CONSTRAINT "users_class_id_fkey" TO "users_school_code_fkey";

CREATE TYPE "UserRole" AS ENUM ('student', 'teacher', 'admin');

ALTER TABLE "users"
  ADD COLUMN "role" "UserRole" NOT NULL DEFAULT 'student',
  ADD CONSTRAINT "users_role_school_membership_check"
    CHECK (
      ("role" = 'admin' AND "school_code" IS NULL)
      OR ("role" IN ('student', 'teacher') AND "school_code" IS NOT NULL)
    );

ALTER TABLE "schools"
  ADD CONSTRAINT "schools_reserved_code_check"
    CHECK (upper("school_code") <> 'AD00');
