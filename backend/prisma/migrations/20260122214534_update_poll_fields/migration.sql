/*
  Warnings:

  - You are about to drop the column `isReady` on the `Poll` table. All the data in the column will be lost.
  - You are about to drop the column `messageCount` on the `Poll` table. All the data in the column will be lost.
  - You are about to drop the column `messagesAllowed` on the `Poll` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "Poll" DROP COLUMN "isReady",
DROP COLUMN "messageCount",
DROP COLUMN "messagesAllowed",
ADD COLUMN     "goProfileAllowed" BOOLEAN NOT NULL DEFAULT true;
