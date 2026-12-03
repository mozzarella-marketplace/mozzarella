BEGIN;

CREATE TYPE "SessionStatus" AS ENUM ('inProgress', 'success', 'closed');

CREATE TABLE "Session" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "customerId" UUID NOT NULL,
  "status" "SessionStatus" NOT NULL DEFAULT 'inProgress',
  CONSTRAINT "Session_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Session_userId_customerId_key" ON "Session"("userId", "customerId");

ALTER TABLE "Session"
ADD CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "Session"
ADD CONSTRAINT "Session_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "customers"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM (
      SELECT "sessionId" FROM "UserStory"
      UNION
      SELECT "sessionId" FROM "ConversationMessage"
      UNION
      SELECT "sessionId" FROM "CodeVersion"
    ) legacy
    LEFT JOIN "users" u ON u."id" = split_part(legacy."sessionId", ':', 1)
    LEFT JOIN "customers" c ON c."id"::text = lower(split_part(legacy."sessionId", ':', 2))
    WHERE u."id" IS NULL OR c."id" IS NULL
      OR lower(legacy."sessionId") <> lower(u."id" || ':' || c."id"::text)
  ) THEN
    RAISE EXCEPTION 'Cannot migrate workspace records without a valid user and customer; reconcile their session IDs first';
  END IF;

  IF EXISTS (
    SELECT 1 FROM "UserStory"
    GROUP BY split_part("sessionId", ':', 1), lower(split_part("sessionId", ':', 2))
    HAVING count(*) > 1
  ) THEN
    RAISE EXCEPTION 'Cannot migrate multiple user stories for the same user and customer; reconcile them first';
  END IF;
END $$;

INSERT INTO "Session" ("id", "userId", "customerId", "status")
SELECT u."id" || ':' || c."id"::text, u."id", c."id",
  CASE WHEN completion."id" IS NOT NULL THEN 'success'::"SessionStatus"
       ELSE 'inProgress'::"SessionStatus" END
FROM (
  SELECT "sessionId" FROM "UserStory"
  UNION
  SELECT "sessionId" FROM "ConversationMessage"
  UNION
  SELECT "sessionId" FROM "CodeVersion"
  UNION
  SELECT "user_id" || ':' || "customer_id"::text FROM "customer_completions"
) legacy
JOIN "users" u ON u."id" = split_part(legacy."sessionId", ':', 1)
JOIN "customers" c ON c."id"::text = lower(split_part(legacy."sessionId", ':', 2))
LEFT JOIN "customer_completions" completion
  ON completion."user_id" = u."id" AND completion."customer_id" = c."id"
ON CONFLICT ("userId", "customerId") DO NOTHING;

UPDATE "UserStory" SET "sessionId" = split_part("sessionId", ':', 1) || ':' || lower(split_part("sessionId", ':', 2));
UPDATE "ConversationMessage" SET "sessionId" = split_part("sessionId", ':', 1) || ':' || lower(split_part("sessionId", ':', 2));
UPDATE "CodeVersion" SET "sessionId" = split_part("sessionId", ':', 1) || ':' || lower(split_part("sessionId", ':', 2));

ALTER TABLE "UserStory" ADD CONSTRAINT "UserStory_sessionId_fkey"
FOREIGN KEY ("sessionId") REFERENCES "Session"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ConversationMessage" ADD CONSTRAINT "ConversationMessage_sessionId_fkey"
FOREIGN KEY ("sessionId") REFERENCES "Session"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "CodeVersion" ADD CONSTRAINT "CodeVersion_sessionId_fkey"
FOREIGN KEY ("sessionId") REFERENCES "Session"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "ConversationMessage" DROP CONSTRAINT "ConversationMessage_codeVersionId_fkey";
DROP INDEX "ConversationMessage_codeVersionId_key";
ALTER TABLE "ConversationMessage" DROP COLUMN "codeVersionId";
ALTER TABLE "CodeVersion" DROP COLUMN "reviewAccepted", DROP COLUMN "rewardCoinsAwarded";

DROP TABLE "customer_completions";

COMMIT;
