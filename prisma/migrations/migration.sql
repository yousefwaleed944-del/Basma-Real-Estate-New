-- Add a dedicated classification for rental units.
CREATE TYPE "RentalType" AS ENUM ('FURNISHED', 'NEW_LAW');
ALTER TABLE "Unit" ADD COLUMN "rentalType" "RentalType";
