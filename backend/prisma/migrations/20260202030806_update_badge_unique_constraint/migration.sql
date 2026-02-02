/*
  Warnings:

  - A unique constraint covering the columns `[userId,category,period,periodStart,placement,pollId]` on the table `Badge` will be added. If there are existing duplicate values, this will fail.

*/
-- DropIndex
DROP INDEX "Badge_userId_category_period_periodStart_key";

-- CreateIndex
CREATE UNIQUE INDEX "Badge_userId_category_period_periodStart_placement_pollId_key" ON "Badge"("userId", "category", "period", "periodStart", "placement", "pollId");
