ALTER TABLE "teacher_provisionings" RENAME TO "account_provisionings";
ALTER TABLE "account_provisionings"
  RENAME CONSTRAINT "teacher_provisionings_pkey" TO "account_provisionings_pkey";
ALTER TABLE "account_provisionings"
  RENAME CONSTRAINT "teacher_provisionings_school_code_fkey" TO "account_provisionings_school_code_fkey";
ALTER INDEX "teacher_provisionings_school_code_personal_code_key"
  RENAME TO "account_provisionings_school_code_personal_code_key";
ALTER TABLE "account_provisionings"
  ADD COLUMN "role" "UserRole" NOT NULL DEFAULT 'teacher',
  ADD CONSTRAINT "account_provisionings_role_check"
    CHECK ("role" IN ('student', 'teacher'));
ALTER TABLE "account_provisionings" ALTER COLUMN "role" DROP DEFAULT;
