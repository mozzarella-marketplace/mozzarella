ALTER TABLE "CodeVersion" ADD COLUMN "files" JSONB;

UPDATE "CodeVersion"
SET "files" = jsonb_build_array(jsonb_build_object('name', 'code', 'content', "content"));

ALTER TABLE "CodeVersion" ALTER COLUMN "files" SET NOT NULL;
ALTER TABLE "CodeVersion" DROP COLUMN "content";
