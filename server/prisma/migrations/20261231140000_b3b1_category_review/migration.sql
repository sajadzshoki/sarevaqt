-- B3b-1 follow-up: active-only catalog fields, category review, central notifications.

UPDATE "businesses" AS b
SET "service_count" = (
  SELECT COUNT(*) FROM "services" AS s
  WHERE s."business_id" = b."id" AND s."active" = true
);

UPDATE "businesses" AS b
SET "search_text" = lower(trim(both FROM concat_ws(
  ' ',
  b."name",
  (
    SELECT string_agg(s."name", ' ')
    FROM "services" AS s
    WHERE s."business_id" = b."id" AND s."active" = true
  )
)));

ALTER TABLE "services" ADD CONSTRAINT "services_duration_minutes_check"
  CHECK ("duration_minutes" IS NULL OR ("duration_minutes" >= 1 AND "duration_minutes" <= 1440));

ALTER TABLE "services" ADD CONSTRAINT "services_price_upper_check"
  CHECK ("price" IS NULL OR ("price" >= 0 AND "price" <= 1000000000));

CREATE TYPE "CategoryChangeStatus" AS ENUM ('pending', 'approved', 'rejected', 'replaced');

CREATE TABLE "business_category_change_requests" (
    "id" TEXT NOT NULL,
    "business_id" TEXT NOT NULL,
    "from_category_id" TEXT NOT NULL,
    "from_category_label" TEXT NOT NULL,
    "to_category_id" TEXT NOT NULL,
    "to_category_label" TEXT NOT NULL,
    "status" "CategoryChangeStatus" NOT NULL,
    "rejection_reason" TEXT,
    "requested_by" TEXT NOT NULL,
    "reviewed_by" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reviewed_at" TIMESTAMPTZ(6),
    CONSTRAINT "business_category_change_requests_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "business_category_change_requests_pending_business_id_key"
  ON "business_category_change_requests"("business_id")
  WHERE "status" = 'pending';

CREATE INDEX "business_category_change_requests_business_id_status_idx"
  ON "business_category_change_requests"("business_id", "status");

CREATE INDEX "business_category_change_requests_status_created_at_idx"
  ON "business_category_change_requests"("status", "created_at");

CREATE TABLE "notifications" (
    "id" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "recipient_user_id" TEXT NOT NULL,
    "booking_id" TEXT,
    "business_id" TEXT NOT NULL,
    "business_name" TEXT NOT NULL,
    "status" TEXT,
    "business_status" TEXT,
    "staff_name" TEXT,
    "invitation_status" TEXT,
    "previous_status" TEXT,
    "reason" TEXT,
    "title_key" TEXT NOT NULL,
    "message_key" TEXT NOT NULL,
    "title" TEXT,
    "body" TEXT,
    "from_category" TEXT,
    "to_category" TEXT,
    "request_id" TEXT,
    "request_status" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "read" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "notifications_recipient_user_id_created_at_idx"
  ON "notifications"("recipient_user_id", "created_at" DESC);

CREATE INDEX "notifications_read_idx" ON "notifications"("read");
CREATE INDEX "notifications_business_id_idx" ON "notifications"("business_id");

ALTER TABLE "business_category_change_requests"
  ADD CONSTRAINT "business_category_change_requests_business_id_fkey"
  FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "business_category_change_requests"
  ADD CONSTRAINT "business_category_change_requests_requested_by_fkey"
  FOREIGN KEY ("requested_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "business_category_change_requests"
  ADD CONSTRAINT "business_category_change_requests_reviewed_by_fkey"
  FOREIGN KEY ("reviewed_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "notifications"
  ADD CONSTRAINT "notifications_recipient_user_id_fkey"
  FOREIGN KEY ("recipient_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "notifications"
  ADD CONSTRAINT "notifications_business_id_fkey"
  FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
