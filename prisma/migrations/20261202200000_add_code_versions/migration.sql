CREATE TABLE "CodeVersion" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CodeVersion_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "CodeVersion_sessionId_createdAt_id_idx"
ON "CodeVersion"("sessionId", "createdAt", "id");
