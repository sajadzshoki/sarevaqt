-- B3b-1 catalog writes: policy row, audit log, cancellation override.

ALTER TABLE "businesses" ADD COLUMN "cancellation_policy_override" JSONB;

ALTER TABLE "businesses" ADD CONSTRAINT "businesses_booking_horizon_days_check"
  CHECK ("booking_horizon_days" >= 1 AND "booking_horizon_days" <= 365);

ALTER TABLE "services" ADD CONSTRAINT "services_price_non_negative_check"
  CHECK ("price" IS NULL OR "price" >= 0);

CREATE TABLE "platform_policy" (
    "id" TEXT NOT NULL,
    "cancellation_free_hours" INTEGER NOT NULL,
    "deposit_refund_percent" INTEGER NOT NULL,
    "no_show_refund_percent" INTEGER NOT NULL,
    "commission_rate_default" DECIMAL(5,2) NOT NULL,
    "deposit_min_percent" INTEGER NOT NULL,
    "deposit_max_percent" INTEGER NOT NULL,
    "deposit_min_fixed" INTEGER NOT NULL,
    "deposit_max_fixed" INTEGER NOT NULL,
    "business_document_required" BOOLEAN NOT NULL DEFAULT false,
    "payment_hold_minutes" INTEGER NOT NULL,
    "referral_rewards_enabled" BOOLEAN NOT NULL DEFAULT true,
    "referral_discount_percent" INTEGER NOT NULL DEFAULT 20,
    "referral_required_invites" INTEGER NOT NULL DEFAULT 2,
    "referral_max_coupons_per_user" INTEGER NOT NULL DEFAULT 1,
    "referral_max_discount_amount" INTEGER,
    "referral_limit_to_commission" BOOLEAN NOT NULL DEFAULT false,
    "founding_enabled" BOOLEAN NOT NULL DEFAULT true,
    "founding_limit_per_category" INTEGER NOT NULL DEFAULT 100,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    CONSTRAINT "platform_policy_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "platform_policy_percent_check" CHECK (
      "deposit_refund_percent" BETWEEN 0 AND 100
      AND "no_show_refund_percent" BETWEEN 0 AND 100
      AND "commission_rate_default" BETWEEN 0 AND 100
      AND "deposit_min_percent" BETWEEN 0 AND 100
      AND "deposit_max_percent" BETWEEN 0 AND 100
      AND "deposit_min_percent" <= "deposit_max_percent"
      AND "referral_discount_percent" BETWEEN 0 AND 100
    ),
    CONSTRAINT "platform_policy_deposit_fixed_check" CHECK (
      "deposit_min_fixed" >= 0 AND "deposit_max_fixed" >= "deposit_min_fixed"
    ),
    CONSTRAINT "platform_policy_hold_check" CHECK (
      "payment_hold_minutes" >= 0 AND "payment_hold_minutes" <= 1440
    )
);

INSERT INTO "platform_policy" (
  "id",
  "cancellation_free_hours",
  "deposit_refund_percent",
  "no_show_refund_percent",
  "commission_rate_default",
  "deposit_min_percent",
  "deposit_max_percent",
  "deposit_min_fixed",
  "deposit_max_fixed",
  "business_document_required",
  "payment_hold_minutes",
  "updated_at"
) VALUES (
  'default', 6, 0, 0, 10, 0, 50, 0, 5000000, false, 10, CURRENT_TIMESTAMP
);

CREATE TABLE "audit_log" (
    "id" TEXT NOT NULL,
    "actor_id" TEXT NOT NULL,
    "section" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "subject_id" TEXT NOT NULL,
    "subject_name" TEXT NOT NULL,
    "metadata" JSONB,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "audit_log_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "audit_log_actor_id_idx" ON "audit_log"("actor_id");
CREATE INDEX "audit_log_created_at_idx" ON "audit_log"("created_at");
CREATE INDEX "audit_log_section_idx" ON "audit_log"("section");

ALTER TABLE "audit_log" ADD CONSTRAINT "audit_log_actor_id_fkey"
  FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
