-- B2 auth: users, sessions, OTP challenges, admin accounts.
-- city_id / neighborhood_id / business_id stay text without FKs until B3 catalog tables.

CREATE TYPE "UserRole" AS ENUM ('customer', 'business', 'staff', 'admin');
CREATE TYPE "OtpPurpose" AS ENUM ('login', 'password', 'admin', 'staff_invite');

CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "name" TEXT NOT NULL DEFAULT '',
    "role" "UserRole" NOT NULL,
    "city_id" TEXT NOT NULL DEFAULT 'tehran',
    "city_selected" BOOLEAN NOT NULL DEFAULT false,
    "neighborhood_id" TEXT,
    "avatar_url" TEXT,
    "address_text" TEXT NOT NULL DEFAULT '',
    "lat" DOUBLE PRECISION,
    "lng" DOUBLE PRECISION,
    "password_hash" TEXT,
    "referral_code" TEXT NOT NULL,
    "business_id" TEXT,
    "business_mode" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "users_phone_format" CHECK ("phone" ~ '^09[0-9]{9}$')
);

CREATE UNIQUE INDEX "users_phone_key" ON "users"("phone");
CREATE UNIQUE INDEX "users_referral_code_key" ON "users"("referral_code");
CREATE INDEX "users_role_idx" ON "users"("role");
CREATE INDEX "users_created_at_idx" ON "users"("created_at");

CREATE TABLE "sessions" (
    "id" TEXT NOT NULL,
    "user_id" TEXT,
    "token_hash" TEXT NOT NULL,
    "admin_authenticated" BOOLEAN NOT NULL DEFAULT false,
    "verified_phone" TEXT,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revoked_at" TIMESTAMPTZ(6),

    CONSTRAINT "sessions_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "sessions_token_hash_key" ON "sessions"("token_hash");
CREATE INDEX "sessions_user_id_idx" ON "sessions"("user_id");
CREATE INDEX "sessions_expires_at_idx" ON "sessions"("expires_at");

ALTER TABLE "sessions"
  ADD CONSTRAINT "sessions_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "otp_challenges" (
    "id" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "purpose" "OtpPurpose" NOT NULL,
    "code_hmac" TEXT NOT NULL,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "consumed_at" TIMESTAMPTZ(6),
    "attempt_count" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "otp_challenges_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "otp_challenges_attempt_count_max" CHECK ("attempt_count" <= 5)
);

CREATE INDEX "otp_challenges_phone_idx" ON "otp_challenges"("phone");
CREATE INDEX "otp_challenges_expires_at_idx" ON "otp_challenges"("expires_at");

CREATE TABLE "admin_accounts" (
    "user_id" TEXT NOT NULL,
    "admin_role" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "permissions" JSONB NOT NULL,

    CONSTRAINT "admin_accounts_pkey" PRIMARY KEY ("user_id")
);

ALTER TABLE "admin_accounts"
  ADD CONSTRAINT "admin_accounts_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
