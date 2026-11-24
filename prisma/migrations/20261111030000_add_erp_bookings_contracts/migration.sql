CREATE TYPE "ErpBookingStatus" AS ENUM ('PENDING', 'CONFIRMED', 'CANCELLED', 'CONVERTED');
CREATE TYPE "ErpContractStatus" AS ENUM ('DRAFT', 'UNDER_REVIEW', 'SIGNED', 'CANCELLED', 'COMPLETED');

CREATE TABLE "ErpBooking" (
  "id" TEXT NOT NULL,
  "bookingNumber" VARCHAR(40) NOT NULL,
  "unitId" TEXT NOT NULL,
  "customerName" VARCHAR(160) NOT NULL,
  "customerPhone" VARCHAR(40) NOT NULL,
  "customerEmail" VARCHAR(180),
  "nationalId" VARCHAR(40),
  "reservationFee" DECIMAL(15,2),
  "currency" VARCHAR(3) NOT NULL DEFAULT 'EGP',
  "bookedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "expiresAt" TIMESTAMP(3),
  "status" "ErpBookingStatus" NOT NULL DEFAULT 'PENDING',
  "notes" TEXT,
  "createdById" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ErpBooking_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ErpContract" (
  "id" TEXT NOT NULL,
  "contractNumber" VARCHAR(40) NOT NULL,
  "bookingId" TEXT,
  "unitId" TEXT NOT NULL,
  "customerName" VARCHAR(160) NOT NULL,
  "customerPhone" VARCHAR(40) NOT NULL,
  "customerEmail" VARCHAR(180),
  "nationalId" VARCHAR(40),
  "contractValue" DECIMAL(15,2) NOT NULL,
  "currency" VARCHAR(3) NOT NULL DEFAULT 'EGP',
  "signedAt" TIMESTAMP(3),
  "startDate" TIMESTAMP(3),
  "endDate" TIMESTAMP(3),
  "status" "ErpContractStatus" NOT NULL DEFAULT 'DRAFT',
  "documentUrl" TEXT,
  "notes" TEXT,
  "createdById" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ErpContract_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ErpBooking_bookingNumber_key" ON "ErpBooking"("bookingNumber");
CREATE INDEX "ErpBooking_unitId_status_idx" ON "ErpBooking"("unitId", "status");
CREATE INDEX "ErpBooking_customerPhone_idx" ON "ErpBooking"("customerPhone");
CREATE INDEX "ErpBooking_status_bookedAt_idx" ON "ErpBooking"("status", "bookedAt");
CREATE INDEX "ErpBooking_createdById_createdAt_idx" ON "ErpBooking"("createdById", "createdAt");

CREATE UNIQUE INDEX "ErpContract_contractNumber_key" ON "ErpContract"("contractNumber");
CREATE UNIQUE INDEX "ErpContract_bookingId_key" ON "ErpContract"("bookingId");
CREATE INDEX "ErpContract_unitId_status_idx" ON "ErpContract"("unitId", "status");
CREATE INDEX "ErpContract_customerPhone_idx" ON "ErpContract"("customerPhone");
CREATE INDEX "ErpContract_status_createdAt_idx" ON "ErpContract"("status", "createdAt");
CREATE INDEX "ErpContract_createdById_createdAt_idx" ON "ErpContract"("createdById", "createdAt");

ALTER TABLE "ErpBooking" ADD CONSTRAINT "ErpBooking_unitId_fkey"
  FOREIGN KEY ("unitId") REFERENCES "Unit"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ErpBooking" ADD CONSTRAINT "ErpBooking_createdById_fkey"
  FOREIGN KEY ("createdById") REFERENCES "ErpUser"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ErpContract" ADD CONSTRAINT "ErpContract_bookingId_fkey"
  FOREIGN KEY ("bookingId") REFERENCES "ErpBooking"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "ErpContract" ADD CONSTRAINT "ErpContract_unitId_fkey"
  FOREIGN KEY ("unitId") REFERENCES "Unit"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ErpContract" ADD CONSTRAINT "ErpContract_createdById_fkey"
  FOREIGN KEY ("createdById") REFERENCES "ErpUser"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- ERP permissions for contracts and bookings.
INSERT INTO "ErpPermission" ("id","code","module","action","description") VALUES
('erp_perm_contracts_view','contracts.view','contracts','view','عرض العقود والحجوزات'),
('erp_perm_contracts_create','contracts.create','contracts','create','إنشاء حجز أو عقد'),
('erp_perm_contracts_update','contracts.update','contracts','update','تعديل حالة الحجز أو العقد'),
('erp_perm_contracts_approve','contracts.approve','contracts','approve','تأكيد الحجز أو اعتماد العقد')
ON CONFLICT ("code") DO NOTHING;
