-- B3a catalog read side: locations, categories, businesses, services, home banner.
-- Location rows are inserted here so users.city_id can gain a FK before runtime seed.

CREATE TYPE "BusinessMode" AS ENUM ('booking', 'showcase');
CREATE TYPE "BusinessStatus" AS ENUM ('pending', 'approved', 'rejected', 'suspended');
CREATE TYPE "PaymentMode" AS ENUM ('none', 'deposit');
CREATE TYPE "DepositKind" AS ENUM ('percent', 'fixed');

CREATE TABLE "provinces" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    CONSTRAINT "provinces_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "cities" (
    "id" TEXT NOT NULL,
    "province_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    CONSTRAINT "cities_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "neighborhoods" (
    "id" TEXT NOT NULL,
    "city_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    CONSTRAINT "neighborhoods_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "categories" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "icon" TEXT NOT NULL,
    "image_url" TEXT,
    "tone" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "show_on_home" BOOLEAN NOT NULL DEFAULT true,
    CONSTRAINT "categories_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "businesses" (
    "id" TEXT NOT NULL,
    "owner_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category_id" TEXT NOT NULL,
    "category_label" TEXT NOT NULL,
    "mode" "BusinessMode" NOT NULL,
    "status" "BusinessStatus" NOT NULL,
    "phone" TEXT NOT NULL DEFAULT '',
    "about" TEXT NOT NULL DEFAULT '',
    "address" TEXT NOT NULL DEFAULT '',
    "address_text" TEXT NOT NULL DEFAULT '',
    "map_pin" TEXT NOT NULL DEFAULT '',
    "province_id" TEXT NOT NULL,
    "city_id" TEXT NOT NULL,
    "neighborhood_id" TEXT NOT NULL,
    "lat" DOUBLE PRECISION,
    "lng" DOUBLE PRECISION,
    "logo_url" TEXT,
    "cover_url" TEXT NOT NULL,
    "booking_horizon_days" INTEGER NOT NULL DEFAULT 30,
    "commission_rate_override" DECIMAL(5,2),
    "rating" DECIMAL(3,2) NOT NULL DEFAULT 0,
    "review_count" INTEGER NOT NULL DEFAULT 0,
    "referral_code" TEXT NOT NULL,
    "rejection_reason" TEXT,
    "approved_at" TIMESTAMPTZ(6),
    "approved_by" TEXT,
    "is_verified" BOOLEAN NOT NULL DEFAULT false,
    "is_open" BOOLEAN NOT NULL DEFAULT true,
    "distance_km" DECIMAL(6,2) NOT NULL DEFAULT 0,
    "service_count" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "businesses_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "businesses_booking_horizon_check" CHECK ("booking_horizon_days" >= 1 AND "booking_horizon_days" <= 365)
);

CREATE TABLE "business_gallery_images" (
    "id" TEXT NOT NULL,
    "business_id" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL,
    CONSTRAINT "business_gallery_images_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "business_amenities" (
    "business_id" TEXT NOT NULL,
    "amenity_key" TEXT NOT NULL,
    CONSTRAINT "business_amenities_pkey" PRIMARY KEY ("business_id","amenity_key")
);

CREATE TABLE "services" (
    "id" TEXT NOT NULL,
    "business_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "duration_minutes" INTEGER,
    "price" BIGINT,
    "image_url" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "payment_mode" "PaymentMode" NOT NULL DEFAULT 'none',
    "deposit_kind" "DepositKind",
    "deposit_value" INTEGER,
    CONSTRAINT "services_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "services_deposit_value_check" CHECK ("deposit_value" IS NULL OR "deposit_value" >= 0),
    CONSTRAINT "services_deposit_price_check" CHECK ("price" IS NULL OR "deposit_value" IS NULL OR "deposit_value" <= "price")
);

CREATE TABLE "home_banner" (
    "id" TEXT NOT NULL,
    "discount_percent" INTEGER NOT NULL,
    "subtitle" TEXT NOT NULL,
    "image_url" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    CONSTRAINT "home_banner_pkey" PRIMARY KEY ("id")
);

INSERT INTO "provinces" ("id", "name", "active") VALUES
  ('province-tehran', 'تهران', true),
  ('province-shiraz', 'فارس', true),
  ('province-isfahan', 'اصفهان', true);

INSERT INTO "cities" ("id", "province_id", "name", "active") VALUES
  ('tehran', 'province-tehran', 'تهران', true),
  ('shiraz', 'province-shiraz', 'شیراز', true),
  ('isfahan', 'province-isfahan', 'اصفهان', true);

INSERT INTO "neighborhoods" ("id", "city_id", "name", "active") VALUES
  ('tehran-central', 'tehran', 'مرکزی', true),
  ('tehran-north', 'tehran', 'شمالی', true),
  ('tehran-south', 'tehran', 'جنوبی', true),
  ('shariati', 'tehran', 'شریعتی', true),
  ('vanak', 'tehran', 'ونک', true),
  ('fardowsi', 'shiraz', 'فردوسی', true),
  ('shiraz-central', 'shiraz', 'مرکزی', true),
  ('isfahan-central', 'isfahan', 'مرکزی', true);

CREATE INDEX "cities_province_id_idx" ON "cities"("province_id");
CREATE INDEX "neighborhoods_city_id_idx" ON "neighborhoods"("city_id");
CREATE INDEX "categories_active_sort_order_id_idx" ON "categories"("active", "sort_order", "id");
CREATE UNIQUE INDEX "businesses_owner_id_key" ON "businesses"("owner_id");
CREATE UNIQUE INDEX "businesses_referral_code_key" ON "businesses"("referral_code");
CREATE INDEX "businesses_city_id_idx" ON "businesses"("city_id");
CREATE INDEX "businesses_neighborhood_id_idx" ON "businesses"("neighborhood_id");
CREATE INDEX "businesses_category_id_idx" ON "businesses"("category_id");
CREATE INDEX "businesses_status_idx" ON "businesses"("status");
CREATE INDEX "businesses_mode_idx" ON "businesses"("mode");
CREATE INDEX "businesses_owner_id_idx" ON "businesses"("owner_id");
CREATE INDEX "businesses_province_id_idx" ON "businesses"("province_id");
CREATE INDEX "businesses_approved_by_idx" ON "businesses"("approved_by");
CREATE INDEX "businesses_city_id_status_mode_idx" ON "businesses"("city_id", "status", "mode");
CREATE INDEX "businesses_city_id_status_rating_review_count_id_idx" ON "businesses"("city_id", "status", "rating", "review_count", "id");
CREATE INDEX "businesses_city_id_status_neighborhood_id_idx" ON "businesses"("city_id", "status", "neighborhood_id");
CREATE INDEX "business_gallery_images_business_id_idx" ON "business_gallery_images"("business_id");
CREATE INDEX "business_amenities_amenity_key_idx" ON "business_amenities"("amenity_key");
CREATE INDEX "services_business_id_idx" ON "services"("business_id");
CREATE INDEX "services_business_id_active_idx" ON "services"("business_id", "active");
CREATE INDEX "users_city_id_idx" ON "users"("city_id");
CREATE INDEX "users_neighborhood_id_idx" ON "users"("neighborhood_id");
CREATE INDEX "users_business_id_idx" ON "users"("business_id");

ALTER TABLE "cities" ADD CONSTRAINT "cities_province_id_fkey" FOREIGN KEY ("province_id") REFERENCES "provinces"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "neighborhoods" ADD CONSTRAINT "neighborhoods_city_id_fkey" FOREIGN KEY ("city_id") REFERENCES "cities"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "users" ADD CONSTRAINT "users_city_id_fkey" FOREIGN KEY ("city_id") REFERENCES "cities"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "users" ADD CONSTRAINT "users_neighborhood_id_fkey" FOREIGN KEY ("neighborhood_id") REFERENCES "neighborhoods"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "businesses" ADD CONSTRAINT "businesses_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "businesses" ADD CONSTRAINT "businesses_approved_by_fkey" FOREIGN KEY ("approved_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "businesses" ADD CONSTRAINT "businesses_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "businesses" ADD CONSTRAINT "businesses_province_id_fkey" FOREIGN KEY ("province_id") REFERENCES "provinces"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "businesses" ADD CONSTRAINT "businesses_city_id_fkey" FOREIGN KEY ("city_id") REFERENCES "cities"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "businesses" ADD CONSTRAINT "businesses_neighborhood_id_fkey" FOREIGN KEY ("neighborhood_id") REFERENCES "neighborhoods"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "users" ADD CONSTRAINT "users_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "business_gallery_images" ADD CONSTRAINT "business_gallery_images_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "business_amenities" ADD CONSTRAINT "business_amenities_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "services" ADD CONSTRAINT "services_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
