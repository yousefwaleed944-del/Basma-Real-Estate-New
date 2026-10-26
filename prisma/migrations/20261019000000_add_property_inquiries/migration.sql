CREATE TYPE "UnitPurpose" AS ENUM ('SALE', 'RENT');
ALTER TABLE "Unit" ADD COLUMN "purpose" "UnitPurpose" NOT NULL DEFAULT 'SALE';
CREATE TYPE "InquiryStatus" AS ENUM ('NEW', 'CONTACTED', 'QUALIFIED', 'CLOSED');
CREATE TABLE "PropertyInquiry" (
  "id" TEXT NOT NULL, "name" VARCHAR(160) NOT NULL, "phone" VARCHAR(40) NOT NULL,
  "email" VARCHAR(180), "intent" VARCHAR(20) NOT NULL, "propertyType" VARCHAR(40) NOT NULL,
  "preferredArea" VARCHAR(180) NOT NULL, "budgetMin" DECIMAL(15,2), "budgetMax" DECIMAL(15,2),
  "areaMin" DECIMAL(10,2), "areaMax" DECIMAL(10,2), "bedrooms" INTEGER, "payment" VARCHAR(40),
  "notes" TEXT, "status" "InquiryStatus" NOT NULL DEFAULT 'NEW',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "PropertyInquiry_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "PropertyInquiry_status_createdAt_idx" ON "PropertyInquiry"("status", "createdAt");
CREATE INDEX "PropertyInquiry_phone_idx" ON "PropertyInquiry"("phone");
