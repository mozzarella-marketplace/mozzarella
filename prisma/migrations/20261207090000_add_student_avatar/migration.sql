ALTER TABLE "users"
ADD COLUMN "avatar_configuration" JSONB NOT NULL
DEFAULT '{"body":"mozzarella","eyes":"bright","mouth":"calm","accessories":[]}';
