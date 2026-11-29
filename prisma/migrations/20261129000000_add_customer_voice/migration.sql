-- Store each customer's voice in its own columns. The speaking style previously lived in the problem brief
-- background, so existing rows keep it and the brief no longer carries it.
ALTER TABLE "customers" ADD COLUMN "personality" TEXT,
ADD COLUMN "speaking_style" TEXT;

UPDATE "customers"
SET "speaking_style" = "problem_brief" #>> '{background,communicationStyle}',
    "problem_brief" = "problem_brief" #- '{background,communicationStyle}'
WHERE "problem_brief" #> '{background,communicationStyle}' IS NOT NULL;
