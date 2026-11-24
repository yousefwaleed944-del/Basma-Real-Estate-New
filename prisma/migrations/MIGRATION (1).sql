-- Run this migration against the same PostgreSQL database used by Prisma.
ALTER TABLE "Unit"
  ADD COLUMN IF NOT EXISTS "paymentSystem" TEXT,
  ADD COLUMN IF NOT EXISTS "installmentDurationMonths" INTEGER,
  ADD COLUMN IF NOT EXISTS "deliveryDate" TIMESTAMP(3);
