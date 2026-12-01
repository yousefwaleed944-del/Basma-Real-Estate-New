-- Run the SELECT first and confirm these are the existing rental records.
SELECT id, code, title, available, purpose, "rentalType"
FROM "Unit"
WHERE purpose = 'RENT'
ORDER BY "createdAt" DESC;

-- The owner confirmed all currently available rental units are furnished.
-- This updates only currently available rentals; classify unavailable/historical
-- rental records separately if they exist.
UPDATE "Unit"
SET "rentalType" = 'FURNISHED'
WHERE purpose = 'RENT'
  AND available = TRUE
  AND "rentalType" IS NULL;
