-- AlterTable
ALTER TABLE "Conversation" ADD COLUMN     "mutedA" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "mutedB" BOOLEAN NOT NULL DEFAULT false;
