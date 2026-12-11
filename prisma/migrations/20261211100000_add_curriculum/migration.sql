ALTER TABLE "customers" ADD COLUMN IF NOT EXISTS "curriculum_reviewed" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "customers" DROP COLUMN IF EXISTS "difficulty";
DROP TYPE IF EXISTS "DifficultyLevel";

CREATE TABLE IF NOT EXISTS "curriculum_topics" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "label" TEXT NOT NULL,
  "position" INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS "curriculum_skills" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "label" TEXT NOT NULL,
  "position" INTEGER NOT NULL,
  "topic_id" TEXT NOT NULL REFERENCES "curriculum_topics"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS "customer_skills" (
  "customer_id" UUID NOT NULL REFERENCES "customers"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "skill_id" TEXT NOT NULL REFERENCES "curriculum_skills"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  PRIMARY KEY ("customer_id", "skill_id")
);

CREATE INDEX IF NOT EXISTS "customer_skills_skill_id_idx" ON "customer_skills"("skill_id");
