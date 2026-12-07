-- CreateTable
CREATE TABLE "vehicle_price_rules" (
    "id" TEXT NOT NULL,
    "vehicleId" TEXT NOT NULL,
    "startDate" DATE NOT NULL,
    "endDate" DATE NOT NULL,
    "pricePerDay" DECIMAL(10,2) NOT NULL,
    "label" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "vehicle_price_rules_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "vehicle_price_rules_vehicleId_startDate_endDate_idx" ON "vehicle_price_rules"("vehicleId", "startDate", "endDate");

-- AddForeignKey
ALTER TABLE "vehicle_price_rules" ADD CONSTRAINT "vehicle_price_rules_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "vehicles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

