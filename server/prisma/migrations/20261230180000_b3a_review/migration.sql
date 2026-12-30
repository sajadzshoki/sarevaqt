-- B3a review: optional neighborhood, public map point, normalized search text.

CREATE EXTENSION IF NOT EXISTS pg_trgm;

ALTER TABLE "businesses" ALTER COLUMN "neighborhood_id" DROP NOT NULL;

ALTER TABLE "businesses" ADD COLUMN "map_lat" DOUBLE PRECISION;
ALTER TABLE "businesses" ADD COLUMN "map_lng" DOUBLE PRECISION;
ALTER TABLE "businesses" ADD COLUMN "search_text" TEXT NOT NULL DEFAULT '';

CREATE INDEX "businesses_search_text_idx" ON "businesses"("search_text");
CREATE INDEX "businesses_search_text_trgm_idx" ON "businesses" USING gin ("search_text" gin_trgm_ops);
