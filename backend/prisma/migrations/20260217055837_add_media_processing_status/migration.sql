-- CreateEnum
CREATE TYPE "MediaProcessingStatus" AS ENUM ('PROCESSING', 'READY', 'FAILED');

-- AlterTable
ALTER TABLE "Media" ADD COLUMN     "processingStatus" "MediaProcessingStatus" NOT NULL DEFAULT 'READY';
