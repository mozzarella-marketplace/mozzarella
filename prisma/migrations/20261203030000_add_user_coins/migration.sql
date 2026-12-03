BEGIN;

ALTER TABLE "users" ADD COLUMN "coins" INTEGER NOT NULL DEFAULT 0;

UPDATE "users" AS u
SET "coins" = balances."coins"
FROM (
  SELECT s."userId", SUM(c."reward_coins") AS "coins"
  FROM "Session" AS s
  JOIN "customers" AS c ON c."id" = s."customerId"
  WHERE s."status" = 'success'
  GROUP BY s."userId"
) AS balances
WHERE u."id" = balances."userId";

COMMIT;
