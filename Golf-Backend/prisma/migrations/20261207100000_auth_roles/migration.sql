-- CreateEnum
CREATE TYPE "Role" AS ENUM ('USER', 'ADMIN');

-- AlterEnum
ALTER TYPE "BookingSource" ADD VALUE 'WALK_IN';

-- DropIndex
DROP INDEX "User_email_idx";

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "passwordHash" TEXT,
ADD COLUMN     "role" "Role" NOT NULL DEFAULT 'USER',
ADD COLUMN     "username" TEXT,
ALTER COLUMN "phone" DROP NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "User_username_key" ON "User"("username");

-- Normalise emails and keep each email on its oldest user only, so the unique index can be created
UPDATE "User" SET "email" = NULLIF(lower(trim("email")), '') WHERE "email" IS NOT NULL;
UPDATE "User" u SET "email" = NULL
WHERE u."email" IS NOT NULL
  AND EXISTS (
    SELECT 1 FROM "User" o
    WHERE o."email" = u."email"
      AND (o."createdAt" < u."createdAt" OR (o."createdAt" = u."createdAt" AND o."id" < u."id"))
  );

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "User_role_idx" ON "User"("role");

