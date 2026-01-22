/*
  Warnings:

  - You are about to drop the column `popularityScore` on the `Poll` table. All the data in the column will be lost.

*/
-- DropIndex
DROP INDEX "Poll_popularityScore_idx";

-- AlterTable
ALTER TABLE "Poll" DROP COLUMN "popularityScore";
