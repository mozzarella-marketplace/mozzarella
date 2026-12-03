ALTER TABLE "CodeVersion"
ADD COLUMN "reviewAccepted" BOOLEAN,
ADD COLUMN "rewardCoinsAwarded" INTEGER;

ALTER TABLE "ConversationMessage"
ADD COLUMN "codeVersionId" TEXT;

CREATE UNIQUE INDEX "ConversationMessage_codeVersionId_key"
ON "ConversationMessage"("codeVersionId");

ALTER TABLE "ConversationMessage"
ADD CONSTRAINT "ConversationMessage_codeVersionId_fkey"
FOREIGN KEY ("codeVersionId") REFERENCES "CodeVersion"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "customer_completions" (
  "id" TEXT NOT NULL,
  "user_id" TEXT NOT NULL,
  "customer_id" UUID NOT NULL,
  "reward_coins" INTEGER NOT NULL,
  "completed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "customer_completions_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "customer_completions_user_id_customer_id_key"
ON "customer_completions"("user_id", "customer_id");

ALTER TABLE "customer_completions"
ADD CONSTRAINT "customer_completions_user_id_fkey"
FOREIGN KEY ("user_id") REFERENCES "users"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "customer_completions"
ADD CONSTRAINT "customer_completions_customer_id_fkey"
FOREIGN KEY ("customer_id") REFERENCES "customers"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;
