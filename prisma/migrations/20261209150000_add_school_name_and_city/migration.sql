ALTER TABLE "schools"
  ADD COLUMN "name" TEXT,
  ADD COLUMN "city" TEXT;

UPDATE "schools"
SET
  "name" = 'בית ספר ' || "school_code",
  "city" = 'לא צוין';

ALTER TABLE "schools"
  ALTER COLUMN "name" SET NOT NULL,
  ALTER COLUMN "city" SET NOT NULL;
