-- Optional city/neighborhood coordinates for the public approximate point.

ALTER TABLE "cities" ADD COLUMN "lat" DOUBLE PRECISION;
ALTER TABLE "cities" ADD COLUMN "lng" DOUBLE PRECISION;
ALTER TABLE "neighborhoods" ADD COLUMN "lat" DOUBLE PRECISION;
ALTER TABLE "neighborhoods" ADD COLUMN "lng" DOUBLE PRECISION;

-- Preserve the existing approximate centers for the three seeded cities when still empty.
UPDATE "cities" SET "lat" = 35.7, "lng" = 51.4 WHERE "id" = 'tehran' AND "lat" IS NULL AND "lng" IS NULL;
UPDATE "cities" SET "lat" = 29.6, "lng" = 52.54 WHERE "id" = 'shiraz' AND "lat" IS NULL AND "lng" IS NULL;
UPDATE "cities" SET "lat" = 32.65, "lng" = 51.67 WHERE "id" = 'isfahan' AND "lat" IS NULL AND "lng" IS NULL;
