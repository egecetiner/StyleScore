-- AlterTable
ALTER TABLE "Conversation" ADD COLUMN     "deletedAtA" TIMESTAMP(3),
ADD COLUMN     "deletedAtB" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "Message" ADD COLUMN     "isDelivered" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "votedPolls" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- AlterTable
ALTER TABLE "Vote" ADD COLUMN     "weight" INTEGER NOT NULL DEFAULT 1;

-- CreateIndex
CREATE INDEX "Message_receiverId_isDelivered_idx" ON "Message"("receiverId", "isDelivered");
