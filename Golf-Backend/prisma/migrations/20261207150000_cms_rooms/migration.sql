-- AlterTable
ALTER TABLE "Room" ADD COLUMN     "description" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "imageUrl" TEXT,
ADD COLUMN     "maxDurationHours" INTEGER NOT NULL DEFAULT 3,
ADD COLUMN     "minDurationHours" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN     "peakRate" INTEGER;

-- CreateTable
CREATE TABLE "SiteContent" (
    "key" TEXT NOT NULL,
    "data" JSONB NOT NULL,
    "updatedBy" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SiteContent_pkey" PRIMARY KEY ("key")
);

