-- Online payments: bring-your-own gateway settings, audit log, and payment fields on bookings.
-- Additive only: existing bookings become paymentStatus = UNPAID and are otherwise unchanged.

-- AlterEnum
ALTER TYPE "BookingStatus" ADD VALUE 'PENDING' BEFORE 'CONFIRMED';

-- CreateEnum
CREATE TYPE "PaymentStatus" AS ENUM ('UNPAID', 'PENDING', 'PAID');

-- CreateEnum
CREATE TYPE "PaymentProvider" AS ENUM ('stripe', 'square', 'paypal', 'manual');

-- CreateEnum
CREATE TYPE "PaymentMode" AS ENUM ('test', 'live');

-- AlterTable
ALTER TABLE "Booking" ADD COLUMN     "amountPaid" INTEGER,
ADD COLUMN     "paidAt" TIMESTAMP(3),
ADD COLUMN     "paymentCurrency" VARCHAR(3),
ADD COLUMN     "paymentExpiresAt" TIMESTAMP(3),
ADD COLUMN     "paymentIntentId" TEXT,
ADD COLUMN     "paymentProvider" "PaymentProvider",
ADD COLUMN     "paymentRef" TEXT,
ADD COLUMN     "paymentStatus" "PaymentStatus" NOT NULL DEFAULT 'UNPAID';

-- CreateTable
CREATE TABLE "payment_gateway_settings" (
    "id" UUID NOT NULL,
    "provider" "PaymentProvider" NOT NULL DEFAULT 'stripe',
    "mode" "PaymentMode" NOT NULL DEFAULT 'test',
    "is_enabled" BOOLEAN NOT NULL DEFAULT false,
    "publishable_key" TEXT,
    "secret_key_enc" TEXT,
    "webhook_secret_enc" TEXT,
    "extra_config_enc" TEXT,
    "currency" VARCHAR(3) NOT NULL DEFAULT 'usd',
    "last_verified_at" TIMESTAMP(3),
    "updated_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "payment_gateway_settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" UUID NOT NULL,
    "action" TEXT NOT NULL,
    "actor_id" UUID,
    "actor" TEXT,
    "provider" TEXT,
    "mode" TEXT,
    "changed_fields" TEXT[],
    "result" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "payment_gateway_settings_provider_key" ON "payment_gateway_settings"("provider");

-- CreateIndex
CREATE INDEX "audit_logs_action_created_at_idx" ON "audit_logs"("action", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "Booking_paymentRef_key" ON "Booking"("paymentRef");
