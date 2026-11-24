-- Run this migration against the existing PostgreSQL database.
CREATE TYPE "UnitStatus" AS ENUM ('AVAILABLE', 'RESERVED', 'SOLD');
ALTER TABLE "Unit" ADD COLUMN "status" "UnitStatus" NOT NULL DEFAULT 'AVAILABLE';
UPDATE "Unit" SET "status" = CASE WHEN "available" = TRUE THEN 'AVAILABLE'::"UnitStatus" ELSE 'SOLD'::"UnitStatus" END;
CREATE INDEX "Unit_status_idx" ON "Unit"("status");
