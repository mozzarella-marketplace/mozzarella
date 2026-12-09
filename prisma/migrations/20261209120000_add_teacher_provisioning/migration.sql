CREATE TABLE "teacher_provisionings" (
  "id" UUID NOT NULL,
  "school_code" TEXT NOT NULL,
  "personal_code" TEXT NOT NULL,
  CONSTRAINT "teacher_provisionings_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "teacher_provisionings_school_code_fkey"
    FOREIGN KEY ("school_code") REFERENCES "schools"("school_code")
    ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "teacher_provisionings_school_code_personal_code_key"
  ON "teacher_provisionings"("school_code", "personal_code");
