/*
  Warnings:

  - The values [STYLIST,CHAMPION,STYLE] on the enum `BadgeCategory` will be removed. If these variants are still used in the database, this will fail.
  - The values [ENDED] on the enum `PollStatus` will be removed. If these variants are still used in the database, this will fail.
  - You are about to drop the column `rank` on the `Badge` table. All the data in the column will be lost.
  - You are about to drop the column `timeframe` on the `Badge` table. All the data in the column will be lost.
  - You are about to drop the column `hasLeft` on the `Media` table. All the data in the column will be lost.
  - You are about to drop the column `participants` on the `Poll` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[userId,category,period,periodStart]` on the table `Badge` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `period` to the `Badge` table without a default value. This is not possible if the table is not empty.
  - Added the required column `placement` to the `Badge` table without a default value. This is not possible if the table is not empty.
  - Added the required column `score` to the `Badge` table without a default value. This is not possible if the table is not empty.
  - Added the required column `type` to the `Badge` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "BadgeType" AS ENUM ('FIRST_PLACE', 'SECOND_PLACE', 'THIRD_PLACE');

-- CreateEnum
CREATE TYPE "BadgePeriod" AS ENUM ('DAILY', 'WEEKLY', 'MONTHLY');

-- AlterEnum
BEGIN;
CREATE TYPE "BadgeCategory_new" AS ENUM ('BEST_STYLES', 'COMPETITION_CHAMPIONSHIP', 'BEST_STYLIST');
ALTER TABLE "Badge" ALTER COLUMN "category" TYPE "BadgeCategory_new" USING ("category"::text::"BadgeCategory_new");
ALTER TYPE "BadgeCategory" RENAME TO "BadgeCategory_old";
ALTER TYPE "BadgeCategory_new" RENAME TO "BadgeCategory";
DROP TYPE "BadgeCategory_old";
COMMIT;

-- AlterEnum
BEGIN;
CREATE TYPE "PollStatus_new" AS ENUM ('ACCUMULATING', 'ACTIVE', 'ARCHIVED');
ALTER TABLE "Poll" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "Poll" ALTER COLUMN "status" TYPE "PollStatus_new" USING ("status"::text::"PollStatus_new");
ALTER TYPE "PollStatus" RENAME TO "PollStatus_old";
ALTER TYPE "PollStatus_new" RENAME TO "PollStatus";
DROP TYPE "PollStatus_old";
ALTER TABLE "Poll" ALTER COLUMN "status" SET DEFAULT 'ACTIVE';
COMMIT;

-- DropIndex
DROP INDEX "Badge_category_timeframe_idx";

-- AlterTable
ALTER TABLE "Badge" DROP COLUMN "rank",
DROP COLUMN "timeframe",
ADD COLUMN     "period" "BadgePeriod" NOT NULL,
ADD COLUMN     "placement" INTEGER NOT NULL,
ADD COLUMN     "pollId" TEXT,
ADD COLUMN     "score" DOUBLE PRECISION NOT NULL,
ADD COLUMN     "type" "BadgeType" NOT NULL;

-- AlterTable
ALTER TABLE "Media" DROP COLUMN "hasLeft";

-- AlterTable
ALTER TABLE "Poll" DROP COLUMN "participants",
ADD COLUMN     "archivedAt" TIMESTAMP(3),
ADD COLUMN     "lastVoteAt" TIMESTAMP(3),
ADD COLUMN     "pollData" JSONB,
ADD COLUMN     "popularityScore" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "ratingAverage" DOUBLE PRECISION,
ADD COLUMN     "ratingSum" INTEGER,
ADD COLUMN     "resultsByGender" JSONB;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "blockedAt" TIMESTAMP(3),
ADD COLUMN     "isBlocked" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "lastActiveAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "stylistPoints" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "votesCount" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "Vote" ADD COLUMN     "pointsEarned" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "source" TEXT;

-- DropEnum
DROP TYPE "BadgeTimeframe";

-- CreateTable
CREATE TABLE "CompetitionEntry" (
    "id" TEXT NOT NULL,
    "pollId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "mediaUrl" TEXT NOT NULL,
    "totalPoints" INTEGER NOT NULL DEFAULT 0,
    "placement" INTEGER,
    "hasLeft" BOOLEAN NOT NULL DEFAULT false,
    "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CompetitionEntry_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CompetitionEntry_userId_idx" ON "CompetitionEntry"("userId");

-- CreateIndex
CREATE INDEX "CompetitionEntry_totalPoints_idx" ON "CompetitionEntry"("totalPoints" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "CompetitionEntry_pollId_userId_key" ON "CompetitionEntry"("pollId", "userId");

-- CreateIndex
CREATE INDEX "Badge_category_period_idx" ON "Badge"("category", "period");

-- CreateIndex
CREATE UNIQUE INDEX "Badge_userId_category_period_periodStart_key" ON "Badge"("userId", "category", "period", "periodStart");

-- CreateIndex
CREATE INDEX "Poll_popularityScore_idx" ON "Poll"("popularityScore" DESC);

-- CreateIndex
CREATE INDEX "Poll_voteCount_idx" ON "Poll"("voteCount" DESC);

-- CreateIndex
CREATE INDEX "Poll_ratingAverage_idx" ON "Poll"("ratingAverage" DESC);

-- CreateIndex
CREATE INDEX "Poll_lastVoteAt_idx" ON "Poll"("lastVoteAt");

-- CreateIndex
CREATE INDEX "User_stylistPoints_idx" ON "User"("stylistPoints" DESC);

-- CreateIndex
CREATE INDEX "User_lastActiveAt_idx" ON "User"("lastActiveAt");

-- CreateIndex
CREATE INDEX "Vote_createdAt_idx" ON "Vote"("createdAt");

-- AddForeignKey
ALTER TABLE "CompetitionEntry" ADD CONSTRAINT "CompetitionEntry_pollId_fkey" FOREIGN KEY ("pollId") REFERENCES "Poll"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompetitionEntry" ADD CONSTRAINT "CompetitionEntry_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Block" ADD CONSTRAINT "Block_blockerId_fkey" FOREIGN KEY ("blockerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Block" ADD CONSTRAINT "Block_blockedId_fkey" FOREIGN KEY ("blockedId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
