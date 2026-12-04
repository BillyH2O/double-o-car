-- CreateEnum
CREATE TYPE "DepositStatus" AS ENUM ('NONE', 'PENDING', 'HELD', 'RELEASED', 'RETAINED');

-- AlterTable
ALTER TABLE "vehicles" ADD COLUMN "licensePlate" TEXT,
ADD COLUMN "category" TEXT,
ADD COLUMN "agency" TEXT;

-- AlterTable
ALTER TABLE "bookings" ADD COLUMN "actualPickupAt" TIMESTAMP(3),
ADD COLUMN "actualReturnAt" TIMESTAMP(3),
ADD COLUMN "amountPaid" DECIMAL(10,2) NOT NULL DEFAULT 0,
ADD COLUMN "depositAmount" DECIMAL(10,2),
ADD COLUMN "depositStatus" "DepositStatus" NOT NULL DEFAULT 'NONE',
ADD COLUMN "contractNumber" TEXT,
ADD COLUMN "mileageOut" INTEGER,
ADD COLUMN "mileageIn" INTEGER;

-- CreateIndex
CREATE UNIQUE INDEX "bookings_contractNumber_key" ON "bookings"("contractNumber");

-- Backfill: les réservations payées via Stripe sont soldées
UPDATE "bookings" SET "amountPaid" = "totalPrice" WHERE "stripePaymentIntentId" IS NOT NULL;
