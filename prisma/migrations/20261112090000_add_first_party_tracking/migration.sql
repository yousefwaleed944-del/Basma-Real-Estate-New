CREATE TABLE "TrackingSession" (
  "id" VARCHAR(80) NOT NULL,
  "landingPage" VARCHAR(1000),
  "referrer" VARCHAR(1000),
  "utmSource" VARCHAR(300),
  "utmMedium" VARCHAR(300),
  "utmCampaign" VARCHAR(300),
  "utmTerm" VARCHAR(300),
  "utmContent" VARCHAR(300),
  "fbclid" VARCHAR(500),
  "firstSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "lastSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "TrackingSession_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "TrackingEvent" (
  "id" TEXT NOT NULL,
  "sessionId" VARCHAR(80) NOT NULL,
  "eventName" VARCHAR(80) NOT NULL,
  "pageUrl" VARCHAR(1000),
  "pageTitle" VARCHAR(300),
  "entityType" VARCHAR(60),
  "entityId" VARCHAR(120),
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "TrackingEvent_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "TrackingSession_firstSeenAt_idx" ON "TrackingSession"("firstSeenAt");
CREATE INDEX "TrackingSession_utmSource_firstSeenAt_idx" ON "TrackingSession"("utmSource", "firstSeenAt");
CREATE INDEX "TrackingSession_utmCampaign_firstSeenAt_idx" ON "TrackingSession"("utmCampaign", "firstSeenAt");
CREATE INDEX "TrackingEvent_sessionId_createdAt_idx" ON "TrackingEvent"("sessionId", "createdAt");
CREATE INDEX "TrackingEvent_eventName_createdAt_idx" ON "TrackingEvent"("eventName", "createdAt");
CREATE INDEX "TrackingEvent_createdAt_idx" ON "TrackingEvent"("createdAt");

ALTER TABLE "PropertyInquiry" ADD COLUMN "trackingSessionId" VARCHAR(80);
CREATE INDEX "PropertyInquiry_trackingSessionId_idx" ON "PropertyInquiry"("trackingSessionId");
