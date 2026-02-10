/*
  Warnings:

  - The values [POLL_ENDED] on the enum `NotificationType` will be removed. If these variants are still used in the database, this will fail.
  - The values [ARCHIVED] on the enum `PollStatus` will be removed. If these variants are still used in the database, this will fail.
  - You are about to drop the column `archivedAt` on the `Poll` table. All the data in the column will be lost.
  - You are about to drop the column `expiresAt` on the `Poll` table. All the data in the column will be lost.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "NotificationType_new" AS ENUM ('NEW_FOLLOWER', 'NEW_VOTE', 'NEW_COMMENT', 'BADGE_EARNED', 'COMPETITION_READY', 'NEW_MESSAGE');
ALTER TABLE "Notification" ALTER COLUMN "type" TYPE "NotificationType_new" USING ("type"::text::"NotificationType_new");
ALTER TYPE "NotificationType" RENAME TO "NotificationType_old";
ALTER TYPE "NotificationType_new" RENAME TO "NotificationType";
DROP TYPE "NotificationType_old";
COMMIT;

-- AlterEnum
BEGIN;
CREATE TYPE "PollStatus_new" AS ENUM ('ACCUMULATING', 'ACTIVE');
ALTER TABLE "Poll" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "Poll" ALTER COLUMN "status" TYPE "PollStatus_new" USING ("status"::text::"PollStatus_new");
ALTER TYPE "PollStatus" RENAME TO "PollStatus_old";
ALTER TYPE "PollStatus_new" RENAME TO "PollStatus";
DROP TYPE "PollStatus_old";
ALTER TABLE "Poll" ALTER COLUMN "status" SET DEFAULT 'ACTIVE';
COMMIT;

-- AlterTable
ALTER TABLE "CompetitionEntry" ADD COLUMN     "thumbnailUrl" TEXT;

-- AlterTable
ALTER TABLE "Media" ADD COLUMN     "thumbnailUrl" TEXT;

-- AlterTable
ALTER TABLE "Poll" DROP COLUMN "archivedAt",
DROP COLUMN "expiresAt";
