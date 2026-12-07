ALTER TABLE "users"
ALTER COLUMN "avatar_configuration"
SET DEFAULT '{"body":"mozzarella","eyes":"bright","mouth":"smile","accessories":[]}'::jsonb;

UPDATE "users"
SET "avatar_configuration" = jsonb_set(
  "avatar_configuration",
  '{mouth}',
  '"smile"'::jsonb
)
WHERE "avatar_configuration" @> '{"body":"mozzarella","eyes":"bright","mouth":"calm","accessories":[]}'::jsonb
  AND "avatar_configuration" = '{"body":"mozzarella","eyes":"bright","mouth":"calm","accessories":[]}'::jsonb;
