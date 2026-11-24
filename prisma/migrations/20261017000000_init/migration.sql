CREATE TYPE "ProjectStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED');
CREATE TYPE "UnitType" AS ENUM ('APARTMENT', 'VILLA', 'TOWNHOUSE', 'TWIN_HOUSE', 'DUPLEX', 'PENTHOUSE', 'STUDIO', 'OFFICE', 'RETAIL', 'CLINIC', 'LAND', 'OTHER');
CREATE TABLE "Developer" (
  "id" TEXT NOT NULL, "name" TEXT NOT NULL, "slug" TEXT NOT NULL, "website" TEXT, "phone" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Developer_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "Project" (
  "id" TEXT NOT NULL, "name" TEXT NOT NULL, "slug" TEXT NOT NULL, "summary" VARCHAR(500), "description" TEXT,
  "country" TEXT NOT NULL DEFAULT 'Egypt', "city" TEXT NOT NULL, "area" TEXT, "address" TEXT,
  "latitude" DECIMAL(10,7), "longitude" DECIMAL(10,7), "developerId" TEXT,
  "status" "ProjectStatus" NOT NULL DEFAULT 'DRAFT', "featured" BOOLEAN NOT NULL DEFAULT false,
  "startingPrice" DECIMAL(15,2), "currency" TEXT NOT NULL DEFAULT 'EGP', "deliveryDate" TIMESTAMP(3), "paymentPlan" TEXT,
  "amenities" TEXT[] DEFAULT ARRAY[]::TEXT[], "images" TEXT[] DEFAULT ARRAY[]::TEXT[], "brochureUrl" TEXT,
  "seoTitle" TEXT, "seoDescription" VARCHAR(320), "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL, "publishedAt" TIMESTAMP(3), CONSTRAINT "Project_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "Unit" (
  "id" TEXT NOT NULL, "projectId" TEXT NOT NULL, "type" "UnitType" NOT NULL DEFAULT 'APARTMENT', "code" TEXT, "title" TEXT,
  "bedrooms" INTEGER NOT NULL DEFAULT 0, "bathrooms" INTEGER NOT NULL DEFAULT 0, "areaSqm" DECIMAL(10,2) NOT NULL,
  "gardenSqm" DECIMAL(10,2), "roofSqm" DECIMAL(10,2), "price" DECIMAL(15,2) NOT NULL, "currency" TEXT NOT NULL DEFAULT 'EGP',
  "downPayment" DECIMAL(15,2), "installmentText" TEXT, "floor" INTEGER, "finishing" TEXT, "available" BOOLEAN NOT NULL DEFAULT true,
  "images" TEXT[] DEFAULT ARRAY[]::TEXT[], "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Unit_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "ImportJob" (
  "id" TEXT NOT NULL, "sourceName" TEXT NOT NULL, "status" TEXT NOT NULL DEFAULT 'PENDING', "totalRows" INTEGER NOT NULL DEFAULT 0,
  "importedRows" INTEGER NOT NULL DEFAULT 0, "failedRows" INTEGER NOT NULL DEFAULT 0, "report" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL, CONSTRAINT "ImportJob_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "AuditLog" (
  "id" TEXT NOT NULL, "actor" TEXT NOT NULL, "action" TEXT NOT NULL, "entityType" TEXT NOT NULL, "entityId" TEXT, "details" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Developer_slug_key" ON "Developer"("slug");
CREATE INDEX "Developer_name_idx" ON "Developer"("name");
CREATE UNIQUE INDEX "Project_slug_key" ON "Project"("slug");
CREATE INDEX "Project_status_createdAt_idx" ON "Project"("status", "createdAt");
CREATE INDEX "Project_city_area_idx" ON "Project"("city", "area");
CREATE INDEX "Project_developerId_idx" ON "Project"("developerId");
CREATE INDEX "Project_startingPrice_idx" ON "Project"("startingPrice");
CREATE INDEX "Project_featured_status_idx" ON "Project"("featured", "status");
CREATE INDEX "Unit_projectId_type_idx" ON "Unit"("projectId", "type");
CREATE INDEX "Unit_price_idx" ON "Unit"("price");
CREATE INDEX "Unit_areaSqm_idx" ON "Unit"("areaSqm");
CREATE INDEX "Unit_available_idx" ON "Unit"("available");
CREATE INDEX "ImportJob_status_createdAt_idx" ON "ImportJob"("status", "createdAt");
CREATE INDEX "AuditLog_entityType_entityId_createdAt_idx" ON "AuditLog"("entityType", "entityId", "createdAt");
CREATE INDEX "AuditLog_actor_createdAt_idx" ON "AuditLog"("actor", "createdAt");
ALTER TABLE "Project" ADD CONSTRAINT "Project_developerId_fkey" FOREIGN KEY ("developerId") REFERENCES "Developer"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Unit" ADD CONSTRAINT "Unit_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

installmentAmount    Decimal? @db.Decimal(15, 2)
installmentCount     Int?
installmentFrequency String?
maintenanceFee       Decimal? @db.Decimal(15, 2)
garageFee            Decimal? @db.Decimal(15, 2)
clubFee              Decimal? @db.Decimal(15, 2)
contacts             Json?
