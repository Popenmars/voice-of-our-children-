-- AlterTable
ALTER TABLE "Conversation" ADD COLUMN "userDeletedAt" TIMESTAMP(3),
ADD COLUMN "adminDeletionNoticeReadAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "Message" ADD COLUMN "editedAt" TIMESTAMP(3),
ADD COLUMN "deletedAt" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "Conversation_userDeletedAt_idx" ON "Conversation"("userDeletedAt");
