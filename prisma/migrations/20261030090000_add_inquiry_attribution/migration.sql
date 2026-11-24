ALTER TABLE "PropertyInquiry"
  ADD COLUMN IF NOT EXISTS "source" VARCHAR(80),
  ADD COLUMN IF NOT EXISTS "campaign" VARCHAR(160),
  ADD COLUMN IF NOT EXISTS "landingPage" VARCHAR(500),
  ADD COLUMN IF NOT EXISTS "referrer" VARCHAR(500),
  ADD COLUMN IF NOT EXISTS "utmSource" VARCHAR(160),
  ADD COLUMN IF NOT EXISTS "utmMedium" VARCHAR(160),
  ADD COLUMN IF NOT EXISTS "utmCampaign" VARCHAR(160);

CREATE INDEX IF NOT EXISTS "PropertyInquiry_source_createdAt_idx"
  ON "PropertyInquiry"("source", "createdAt");
