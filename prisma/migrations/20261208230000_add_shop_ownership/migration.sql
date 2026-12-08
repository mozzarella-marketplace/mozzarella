ALTER TABLE "users" ADD COLUMN "owned_shop_items" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];

UPDATE "users"
SET "owned_shop_items" =
  CASE WHEN "avatar_configuration"->>'body' = 'pizza' THEN ARRAY['pizza'] ELSE ARRAY[]::TEXT[] END ||
  CASE WHEN "avatar_configuration"->'accessories' ? 'earrings' THEN ARRAY['earrings'] ELSE ARRAY[]::TEXT[] END ||
  CASE WHEN "appearance" = 'dark' THEN ARRAY['dark'] ELSE ARRAY[]::TEXT[] END;
