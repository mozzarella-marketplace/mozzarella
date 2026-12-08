ALTER TABLE "users" RENAME COLUMN "dark_mode" TO "appearance";
ALTER TABLE "users" ALTER COLUMN "appearance" DROP DEFAULT;
ALTER TABLE "users" ALTER COLUMN "appearance" TYPE TEXT USING CASE WHEN "appearance" THEN 'dark' ELSE 'default' END;
ALTER TABLE "users" ALTER COLUMN "appearance" SET DEFAULT 'default';
