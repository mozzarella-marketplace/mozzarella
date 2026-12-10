CREATE TABLE "inventory_items" (
  "user_id" TEXT NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "item_id" TEXT NOT NULL,
  PRIMARY KEY ("user_id", "item_id")
);

INSERT INTO "inventory_items" ("user_id", "item_id")
SELECT "id", item_id
FROM "users"
CROSS JOIN LATERAL (
  SELECT 'body:' || ("avatar_configuration"->>'body') AS item_id
  UNION ALL SELECT 'eyes:' || ("avatar_configuration"->>'eyes')
  UNION ALL SELECT 'mouth:' || ("avatar_configuration"->>'mouth')
  UNION ALL SELECT 'accessories:' || value
  FROM jsonb_array_elements_text(
    CASE WHEN jsonb_typeof("avatar_configuration"->'accessories') = 'array'
      THEN "avatar_configuration"->'accessories' ELSE '[]'::jsonb END
  )
) AS equipped
WHERE item_id IS NOT NULL
ON CONFLICT DO NOTHING;
