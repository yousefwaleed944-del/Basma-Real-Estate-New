-- CreateEnum
CREATE TYPE "MarketingCampaignStatus" AS ENUM ('PLANNED', 'ACTIVE', 'PAUSED', 'COMPLETED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "MarketingContentType" AS ENUM ('POST', 'STORY', 'REEL', 'AD', 'EMAIL', 'WHATSAPP', 'LANDING_PAGE', 'OTHER');

-- CreateEnum
CREATE TYPE "MarketingPlatform" AS ENUM ('FACEBOOK', 'INSTAGRAM', 'TIKTOK', 'LINKEDIN', 'GOOGLE', 'WHATSAPP', 'WEBSITE', 'OTHER');

-- CreateEnum
CREATE TYPE "MarketingContentStatus" AS ENUM ('DRAFT', 'READY', 'SCHEDULED', 'PUBLISHED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "MarketingOfferStatus" AS ENUM ('DRAFT', 'ACTIVE', 'EXPIRED', 'ARCHIVED');

-- CreateTable
CREATE TABLE "MarketingCampaign" (
    "id" TEXT NOT NULL,
    "name" VARCHAR(180) NOT NULL,
    "objective" VARCHAR(500),
    "description" TEXT,
    "channels" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "budget" DECIMAL(15,2),
    "currency" VARCHAR(10) NOT NULL DEFAULT 'EGP',
    "startDate" TIMESTAMP(3),
    "endDate" TIMESTAMP(3),
    "status" "MarketingCampaignStatus" NOT NULL DEFAULT 'PLANNED',
    "utmSource" VARCHAR(160),
    "utmMedium" VARCHAR(160),
    "utmCampaign" VARCHAR(160),
    "createdBy" VARCHAR(160),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "MarketingCampaign_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MarketingContent" (
    "id" TEXT NOT NULL,
    "title" VARCHAR(200) NOT NULL,
    "contentType" "MarketingContentType" NOT NULL DEFAULT 'POST',
    "platform" "MarketingPlatform" NOT NULL DEFAULT 'OTHER',
    "bodyAr" TEXT,
    "bodyEn" TEXT,
    "callToAction" VARCHAR(300),
    "hashtags" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "targetAudience" VARCHAR(180),
    "status" "MarketingContentStatus" NOT NULL DEFAULT 'DRAFT',
    "scheduledAt" TIMESTAMP(3),
    "publishedAt" TIMESTAMP(3),
    "campaignId" TEXT,
    "projectId" TEXT,
    "unitId" TEXT,
    "createdBy" VARCHAR(160),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "MarketingContent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MarketingAsset" (
    "id" TEXT NOT NULL,
    "title" VARCHAR(180) NOT NULL,
    "fileUrl" VARCHAR(1000) NOT NULL,
    "mediaType" VARCHAR(40) NOT NULL,
    "altText" VARCHAR(300),
    "tags" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "notes" TEXT,
    "uploadedBy" VARCHAR(160),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "MarketingAsset_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MarketingAudience" (
    "id" TEXT NOT NULL,
    "name" VARCHAR(160) NOT NULL,
    "description" TEXT,
    "ageMin" INTEGER,
    "ageMax" INTEGER,
    "locations" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "interests" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "behaviors" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "painPoints" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "goals" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "platforms" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "MarketingAudience_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MarketingOffer" (
    "id" TEXT NOT NULL,
    "title" VARCHAR(180) NOT NULL,
    "descriptionAr" TEXT,
    "descriptionEn" TEXT,
    "projectId" TEXT,
    "unitId" TEXT,
    "price" DECIMAL(15,2),
    "oldPrice" DECIMAL(15,2),
    "discountPercent" DECIMAL(5,2),
    "paymentPlan" TEXT,
    "validFrom" TIMESTAMP(3),
    "validUntil" TIMESTAMP(3),
    "status" "MarketingOfferStatus" NOT NULL DEFAULT 'DRAFT',
    "campaignId" TEXT,
    "createdBy" VARCHAR(160),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "MarketingOffer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MarketingFAQ" (
    "id" TEXT NOT NULL,
    "questionAr" VARCHAR(500) NOT NULL,
    "questionEn" VARCHAR(500),
    "answerAr" TEXT NOT NULL,
    "answerEn" TEXT,
    "category" VARCHAR(100),
    "projectId" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "MarketingFAQ_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "_MarketingAssetToMarketingContent" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL
);

-- CreateIndex
CREATE INDEX "MarketingCampaign_status_startDate_idx" ON "MarketingCampaign"("status", "startDate");
CREATE INDEX "MarketingCampaign_createdAt_idx" ON "MarketingCampaign"("createdAt");
CREATE INDEX "MarketingContent_status_scheduledAt_idx" ON "MarketingContent"("status", "scheduledAt");
CREATE INDEX "MarketingContent_platform_contentType_idx" ON "MarketingContent"("platform", "contentType");
CREATE INDEX "MarketingContent_campaignId_idx" ON "MarketingContent"("campaignId");
CREATE INDEX "MarketingContent_projectId_idx" ON "MarketingContent"("projectId");
CREATE INDEX "MarketingContent_unitId_idx" ON "MarketingContent"("unitId");
CREATE INDEX "MarketingAsset_mediaType_createdAt_idx" ON "MarketingAsset"("mediaType", "createdAt");
CREATE INDEX "MarketingAsset_title_idx" ON "MarketingAsset"("title");
CREATE INDEX "MarketingAudience_isActive_name_idx" ON "MarketingAudience"("isActive", "name");
CREATE INDEX "MarketingOffer_status_validUntil_idx" ON "MarketingOffer"("status", "validUntil");
CREATE INDEX "MarketingOffer_projectId_idx" ON "MarketingOffer"("projectId");
CREATE INDEX "MarketingOffer_unitId_idx" ON "MarketingOffer"("unitId");
CREATE INDEX "MarketingOffer_campaignId_idx" ON "MarketingOffer"("campaignId");
CREATE INDEX "MarketingFAQ_isActive_sortOrder_idx" ON "MarketingFAQ"("isActive", "sortOrder");
CREATE INDEX "MarketingFAQ_projectId_idx" ON "MarketingFAQ"("projectId");
CREATE INDEX "MarketingFAQ_category_idx" ON "MarketingFAQ"("category");

-- CreateIndex
CREATE UNIQUE INDEX "_MarketingAssetToMarketingContent_AB_unique" ON "_MarketingAssetToMarketingContent"("A", "B");
CREATE INDEX "_MarketingAssetToMarketingContent_B_index" ON "_MarketingAssetToMarketingContent"("B");

-- AddForeignKey
ALTER TABLE "MarketingContent" ADD CONSTRAINT "MarketingContent_campaignId_fkey"
FOREIGN KEY ("campaignId") REFERENCES "MarketingCampaign"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MarketingOffer" ADD CONSTRAINT "MarketingOffer_campaignId_fkey"
FOREIGN KEY ("campaignId") REFERENCES "MarketingCampaign"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_MarketingAssetToMarketingContent" ADD CONSTRAINT "_MarketingAssetToMarketingContent_A_fkey"
FOREIGN KEY ("A") REFERENCES "MarketingAsset"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_MarketingAssetToMarketingContent" ADD CONSTRAINT "_MarketingAssetToMarketingContent_B_fkey"
FOREIGN KEY ("B") REFERENCES "MarketingContent"("id") ON DELETE CASCADE ON UPDATE CASCADE;

