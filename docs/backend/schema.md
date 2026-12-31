# Backend schema (B0)

PostgreSQL design for the Sar Vaght API. Product money, refund, permission and privacy rules stay in
[booking-rules.md](../booking-rules.md) and [data-model.md](../data-model.md). Stack and DB rules:
[backend-rules.md](../backend-rules.md). HTTP contract: [api.md](api.md).

This is the target schema. B1 applied `btree_gist` and `schema_meta`. B2 applied `users`,
`sessions`, `otp_challenges` and `admin_accounts`. B3a applied locations, categories,
businesses, gallery, amenities, services and `home_banner`, and added FKs from
`users.city_id` / `neighborhood_id` / `business_id`. The B3a review migration made
`businesses.neighborhood_id` optional and added `map_lat`/`map_lng`/`search_text`. A later B3a
migration added optional `cities.lat`/`lng` and `neighborhoods.lat`/`lng`. B3b-1 added
`platform_policy`, `audit_log` and `businesses.cancellation_policy_override`. The B3b-1 follow-up
added `business_category_change_requests`, `notifications`, active-only `service_count`/`search_text`
and technical service duration/price checks. Documents, staff, schedules, founding and later domain
tables land with their phases. Mock `localStorage` is not this schema.

## Conventions

- Primary keys are stable `text` ids (same shape as the current client ids).
- Timestamps are `timestamptz` stored in UTC. Schedule weekdays and “today” use Asia/Tehran.
- Money is integer Toman as `bigint`. Percents are `numeric` or integer 0–100 as noted.
- Soft-disable with `active` / status. Rows with financial history are never hard-deleted.
- Every foreign key is indexed. Frequent filters and sorts are indexed and always end with `id`.
- JSONB is used only for snapshots and admin-defined maps (`limits`, `feature_flags`, permissions).
- `updated_at` is maintained on mutable catalog rows. Ledger, refunds, settlements and snapshots are append-only.

## Extensions

```sql
CREATE EXTENSION IF NOT EXISTS btree_gist;
CREATE EXTENSION IF NOT EXISTS pg_trgm;
```

## Enums

| Name | Values |
|---|---|
| `role` | `guest` is session-only; stored accounts: `customer`, `business`, `staff`, `admin` |
| `business_mode` | `booking`, `showcase` |
| `business_status` | `pending`, `approved`, `rejected`, `suspended` |
| `category_change_status` | `pending`, `approved`, `rejected`, `replaced` |
| `booking_status` | `checkout`, `confirmed`, `in_progress`, `completed`, `cancelled`, `no_show` |
| `booking_source` | `online`, `manual` |
| `cancelled_by` | `customer`, `business`, `staff` |
| `payment_mode` | `none`, `deposit` |
| `deposit_kind` | `percent`, `fixed` |
| `payment_status` | `pending`, `succeeded`, `failed` |
| `staff_status` | `invited`, `active`, `rejected`, `cancelled` |
| `ledger_type` | `online_payment`, `commission`, `commission_reversal`, `business_share`, `refund`, `package_sale`, `referral_subsidy`, `manual_booking` |
| `ledger_status` | `pending`, `settled` |
| `payout_method` | `card`, `iban` |
| `referral_owner_kind` | `user`, `business` |
| `referral_status` | `registered`, `qualified` |
| `coupon_status` | `available`, `used` |
| `admin_access` | `none`, `view`, `edit` |

Legacy business statuses `active` / `inactive` are accepted only at an import boundary, never stored.

## Tables

### Identity and sessions

**`users`**
- `id` PK, `phone` UNIQUE NOT NULL, `name` NOT NULL DEFAULT `''`, `role` NOT NULL
- `city_id` FK → `cities`, `city_selected` boolean NOT NULL DEFAULT false
- `neighborhood_id` FK → `neighborhoods` NULL
- `avatar_url`, `address_text`, `lat`, `lng`
- `password_hash` NULL (argon2id)
- `referral_code` UNIQUE NOT NULL
- `active` boolean NOT NULL DEFAULT true
- `created_at`, `updated_at`
- CHECK: phone is a normalized Iranian mobile
- Indexes: `phone`, `role`, `created_at`, `referral_code`

**`sessions`**
- `id` PK, `user_id` FK → `users` NOT NULL
- `token_hash` UNIQUE NOT NULL (store only the hash of the opaque token)
- `admin_authenticated` boolean NOT NULL DEFAULT false
- `expires_at` NOT NULL, `created_at`, `revoked_at` NULL
- Indexes: `user_id`, `expires_at`

**`otp_challenges`** (also mirrored in Redis for rate limits; Redis is not the source of truth for attempts)
- `id` PK (`requestId` returned to the client)
- `phone` NOT NULL, `purpose` (`login` \| `password` \| `admin` \| `staff_invite`)
- `code_hmac` NOT NULL, `expires_at` NOT NULL, `consumed_at` NULL
- `attempt_count` NOT NULL DEFAULT 0 CHECK (`attempt_count` <= 5)
- Indexes: `phone`, `expires_at`

**`admin_accounts`**
- `user_id` PK/FK → `users`, `admin_role` NULL, `active` boolean
- `permissions` JSONB NOT NULL (section → `none`\|`view`\|`edit`)
- Password lives on `users.password_hash`

**`audit_log`**
- `id` PK, `actor_id` FK → `users`, `section`, `action`, `subject_id`, `subject_name`
- `metadata` JSONB, `created_at`
- Append-only. Indexes: `actor_id`, `created_at`, `section`

### Locations and catalog

**`provinces`** `id` PK, `name` NOT NULL, `active` boolean NOT NULL DEFAULT true

**`cities`** `id` PK, `province_id` FK → `provinces` NOT NULL, `name`, `lat` NULL, `lng` NULL, `active`
- Index: `province_id`

**`neighborhoods`** `id` PK, `city_id` FK → `cities` NOT NULL, `name`, `lat` NULL, `lng` NULL, `active`
- Index: `city_id`

**`categories`**
- `id` PK, `name`, `icon`, `image_url`, `tone`
- `active`, `sort_order`, `show_on_home`
- Index: `(active, sort_order, id)`

**`platform_policy`** (single row, admin-editable, never compiled into code)
- Cancellation: `cancellation_free_hours`, `deposit_refund_percent`, `no_show_refund_percent`
- `commission_rate_default`
- Deposit limits: `deposit_min_percent`, `deposit_max_percent`, `deposit_min_fixed`, `deposit_max_fixed`
- `business_document_required`, `payment_hold_minutes`
- Referral: `referral_rewards_enabled`, `referral_discount_percent`, `referral_required_invites`,
  `referral_max_coupons_per_user`, `referral_max_discount_amount`, `referral_limit_to_commission`
- Founding: `founding_enabled`, `founding_limit_per_category`
- CHECK: percents 0–100, min ≤ max, hold minutes 0–1440
- Seed values match booking-rules.md; runtime always reads this row

### Businesses

**`businesses`**
- `id` PK, `owner_id` FK → `users` NOT NULL
- `name`, `category_id` FK → `categories`, `mode`, `status`
- `phone`, `about`, `address` (city/neighborhood label), `address_text`, `map_pin`
- `province_id`, `city_id` FKs; `neighborhood_id` FK NULL — required only when the city has active neighborhoods
- `map_lat`, `map_lng` public approximate point; `search_text` normalized name and service names
- `lat`, `lng`, `logo_url`, `cover_url`
- `booking_horizon_days` NOT NULL DEFAULT 30 CHECK (1–365)
- `commission_rate_override` NULL
- `cancellation_policy_override` JSONB NULL
- `rating` numeric NOT NULL DEFAULT 0, `review_count` int NOT NULL DEFAULT 0 (hot counters)
- `referral_code` UNIQUE NOT NULL
- `rejection_reason`, `approved_at`, `approved_by` FK → `users`
- B3a also stores `category_label`, `is_verified`, `is_open`, `distance_km` and `service_count`
  so public reads match the current mock cards until schedules and reviews exist.
  `service_count` and `search_text` include only active services.
- `created_at`, `updated_at`
- UNIQUE (`owner_id`) — one business per owner in the current product
- Indexes: `city_id`, `neighborhood_id`, `category_id`, `status`, `mode`, `owner_id`,
  `(city_id, status, mode)`, `(city_id, status, rating, review_count, id)`, `search_text`,
  GIN `search_text gin_trgm_ops`

**`business_gallery_images`**
- `id` PK, `business_id` FK, `url` NOT NULL, `sort_order` NOT NULL
- Index: `business_id`

**`business_documents`**
- `id` PK, `business_id` FK, `kind` (`license`\|`other`), `name`, `storage_key` NOT NULL
- Private files. Never store data URLs. Index: `business_id`

**`business_amenities`**
- PK (`business_id`, `amenity_key`)

**`founding_records`**
- `business_id` PK/FK, `category_id`, `rank` NOT NULL, `assigned_at`
- UNIQUE (`category_id`, `rank`)
- Permanent; suspension or category edits never delete the row (D144)

**`services`**
- `id` PK, `business_id` FK NOT NULL, `name` NOT NULL
- `duration_minutes` NULL, `price` bigint NULL, `image_url`, `active`
- `payment_mode`, `deposit_kind`, `deposit_value`
- CHECK: duration 1–1440 when set; price 0–1_000_000_000 when set
- CHECK: deposit_value ≥ 0; if price is set, deposit_value ≤ price
- Indexes: `business_id`, `(business_id, active)`

**`staff`**
- `id` PK, `business_id` FK NOT NULL, `user_id` FK → `users` NULL
- `name`, `phone`, `status`, `active`
- `permissions` text[] DEFAULT `{own_bookings}`
- Indexes: `business_id`, `user_id`, `phone`

**`staff_services`** PK (`staff_id`, `service_id`) — empty set means all business services (legacy)

**`staff_invitations`**
- `id` PK, `business_id`, `staff_id`, `user_id`, `request_id` UNIQUE
- `phone`, `name`, `status`, `code_hmac`, `expires_at`, `created_at`, `updated_at`
- Never persist or return a plaintext OTP
- Indexes: `business_id`, `staff_id`, `request_id`

**`schedule_rules`**
- `id` PK, `business_id` FK NOT NULL, `staff_id` FK NULL
- `weekday` CHECK 0–6, `start_minute`, `end_minute`, `active`
- CHECK: `start_minute` < `end_minute`, minutes 0–1440
- Indexes: `business_id`, `staff_id`

**`schedule_breaks`**
- `id` PK, `business_id` FK NOT NULL, `staff_id` FK NULL
- `weekday`, `start_minute`, `end_minute`, `active`
- Same minute CHECKs. Overlap/containment vs working windows is enforced in the service transaction
- Indexes: `business_id`, `staff_id`

### Bookings, payments, ledger

**`bookings`**
- `id` PK, `business_id` FK, `customer_id` FK → `users` NOT NULL, `staff_id` FK NULL
- `starts_at`, `ends_at` NOT NULL, CHECK (`starts_at` < `ends_at`)
- `status`, `source`
- Snapshots (never rewritten): `business_name`, `business_cover_url`, `customer_name`, `customer_phone`,
  `customer_avatar_url`, `total_duration_minutes`, `total_price`, `deposit_amount`, `paid_total`,
  `balance_due_at_business`, `cancellation_policy` JSONB, `commission_rate`
- Referral snapshots: `referral_coupon_id`, `referral_discount_amount`, `referral_snapshot` JSONB
- `cancelled_by` NULL, `refunded_amount` NULL CHECK (`refunded_amount` ≤ `deposit_amount`)
- `payment_expires_at` NULL, `created_at`
- Legacy first-item columns may be generated from `booking_items` position 0 for compatibility
- Indexes: `business_id`, `customer_id`, `staff_id`, `status`, `starts_at`, `(business_id, starts_at)`,
  `(customer_id, starts_at DESC)`, `payment_expires_at`

**`booking_items`**
- `id` PK, `booking_id` FK, `position` int NOT NULL
- `service_id`, `service_name`, `service_snapshot` JSONB NOT NULL
- `duration_minutes`, `service_price`, `deposit_amount`, `balance_due_at_business`
- UNIQUE (`booking_id`, `position`)
- Immutable after insert

**`booking_holds` / exclusion**
- Active conflict set: `checkout` (until `payment_expires_at`), `confirmed`, `in_progress`, `completed`
- `cancelled` and `no_show` do not conflict
- Resource key: `staff_id` when present; otherwise `business_id` (capacity 1). A legacy booking with
  no `staff_id` also conflicts with every staff resource of that business (booking-rules)
- Raw SQL migration (not Prisma-generated):

```sql
ALTER TABLE bookings
  ADD COLUMN conflict_range tstzrange
  GENERATED ALWAYS AS (tstzrange(starts_at, ends_at, '[)')) STORED;

ALTER TABLE bookings
  ADD CONSTRAINT bookings_staff_excl
  EXCLUDE USING gist (
    staff_id WITH =,
    conflict_range WITH &&
  )
  WHERE (staff_id IS NOT NULL AND status IN ('checkout','confirmed','in_progress','completed'));

ALTER TABLE bookings
  ADD CONSTRAINT bookings_business_excl
  EXCLUDE USING gist (
    business_id WITH =,
    conflict_range WITH &&
  )
  WHERE (staff_id IS NULL AND status IN ('checkout','confirmed','in_progress','completed'));
```

Checkout rows whose hold has expired must be moved out of the conflict set in the same transaction
that releases the hold (status stays `checkout` only while the hold is live, or a `hold_released`
flag is added to the exclusion predicate). Concurrent creates are tested.

**`payments`**
- `id` PK, `booking_id` FK UNIQUE (one aggregate deposit payment)
- `amount` bigint NOT NULL, `kind` = `deposit`, `status`, `paid_at`
- Gateway fields (B5): `gateway`, `authority`, `ref_id`, `verified_amount`
- Indexes: `booking_id`, `status`

**`refunds`**
- `id` PK, `booking_id` FK, `payment_id` FK, `amount` bigint NOT NULL
- `reason`, `created_at`
- Append-only. Index: `booking_id`

**`ledger_entries`**
- `id` PK, `business_id` FK NOT NULL, `booking_id` FK NULL, `package_id` FK NULL
- `type`, `amount` bigint signed (business perspective), `status`, `created_at`
- Append-only. No UPDATE of amount/type. Indexes: `business_id`, `booking_id`, `type`, `created_at`,
  `(business_id, created_at)`

**`settlement_records`**
- `id` PK, `business_id` FK, `amount` bigint, `settlement_date` date, `bank_reference`, `note`
- `created_at`, `created_by` FK → `users`
- Append-only. Index: `business_id`

**`settlement_ledger_entries`** PK (`settlement_id`, `ledger_entry_id`)

**`settlement_reversals`**
- `id` PK, `settlement_id` FK UNIQUE, `reason`, `created_at`, `created_by`
- Append-only

**`settlement_requests`**
- `id` PK, `business_id` FK, `method`, `destination` NOT NULL (encrypted at rest)
- `amount` snapshot, `status` (`pending`\|`fulfilled`), `settlement_id` NULL, `created_at`
- Partial unique: one `pending` row per `business_id`
- Never log card or IBAN

### Reviews, customers, favorites

**`business_customers`**
- `id` PK, `business_id` FK, `customer_id` FK NULL, `phone` NOT NULL, `name`, `avatar_url`, `created_at`
- UNIQUE (`business_id`, `phone`)
- Indexes: `business_id`, `customer_id`, `phone`

**`reviews`**
- `id` PK, `business_id` FK, `customer_id` FK NULL
- `customer_name`, `customer_avatar_url` snapshots
- `booking_id` FK NULL, `source` (`booking`\|`manual_customer`)
- `rating` CHECK 1–5, `text` NOT NULL, `created_at`
- UNIQUE (`booking_id`) WHERE `booking_id` IS NOT NULL
- Indexes: `business_id`, `customer_id`

**`review_moderation`**
- `review_id` PK/FK, `hidden` boolean, `reason`, `updated_at`, `updated_by`

**`favorites`**
- PK (`user_id`, `business_id`), `created_at`
- Indexes: `user_id`, `business_id`

### Campaigns, packages, referrals

**`campaigns`** `id` PK, `title`, `limit` CHECK > 0, `active`, `created_at`
- `used_count` is derived from redemptions (or a stored counter updated in the same transaction)

**`campaign_redemptions`**
- `id` PK, `campaign_id` FK, `customer_id` FK, `created_at`
- UNIQUE (`campaign_id`, `customer_id`)

**`packages`**
- `id` PK, `name`, `price` bigint, `duration_days` CHECK > 0
- `limits` JSONB, `feature_flags` text[], `active`, `created_at`

**`business_packages`**
- `id` PK, `business_id` FK, `package_id` FK
- `package_name`, `package_price` snapshots, `sale_key` UNIQUE NULL
- `status` (`active`\|`expired`), `expires_at`, `created_at`
- Indexes: `business_id`, `package_id`, `expires_at`

**`referral_records`**
- `id` PK, `code`, `referrer_kind`, `referrer_id`, `invitee_user_id` UNIQUE
- `status`, `created_at`, `qualified_at`, `qualifying_booking_id`
- Indexes: `referrer_kind, referrer_id`, `code`

**`referral_coupons`**
- `id` PK, `user_id` FK, `status`, `terms` JSONB NOT NULL
- `issued_at`, `used_booking_id`, `used_at`, `discount_amount`, `restored_at`
- Indexes: `user_id`, `status`

### Content, support, releases, feedback, notifications

**`content_pages`** `id` PK, `slug` UNIQUE (`about`\|`terms`\|`privacy`), `title`, `markdown`, `updated_at`

**`support_content`** single row: `phone`

**`support_faq_items`** `id` PK, `question`, `answer`, `sort_order`

**`app_versions`**
- `id` PK, `platform`, `version_code`, `version_name`, `release_notes_markdown`
- `store_url`, `mandatory`, `published`, `created_at`, `updated_at`
- UNIQUE (`platform`, `version_code`)

**`feedback_categories`** `id` PK, `name`, `active`

**`feedback_items`**
- `id` PK, `user_id` FK, `category_id` FK, `description` CHECK length ≤ 2000
- `status`, `internal_note` (admin only), `created_at`, `updated_at`
- Indexes: `user_id`, `status`, `created_at`

**`home_banner`** single row: `discount_percent`, `subtitle`, `image_url`, `active`

**`business_category_change_requests`**
- `id` PK, `business_id` FK, `from_category_id`/`label`, `to_category_id`/`label`
- `status` (`pending`\|`approved`\|`rejected`\|`replaced`), `rejection_reason`
- `requested_by` FK, `reviewed_by` FK NULL, `created_at`, `reviewed_at`
- Partial unique: one `pending` row per `business_id`

**`notifications`**
- `id` PK, `kind`, `recipient_user_id` FK NOT NULL
- `booking_id`, `business_id`, `business_name`, `status`, `business_status`
- `staff_name`, `invitation_status`, `previous_status`, `reason`
- `title_key`, `message_key`, `title`, `body`, `from_category`, `to_category`, `request_id`, `request_status`
- `created_at`, `read` boolean
- No phone or exact-location payload
- Indexes: `(recipient_user_id, created_at DESC)`, `read`

**`notification_outbox`**
- `id` PK, `channel` (`sms`\|`push`\|`inbox`), `payload` JSONB, `status`, `attempts`
- `next_attempt_at`, `created_at`
- Written in the booking/payment transaction; send happens after commit

**`manual_booking_sms`**
- Rate-limit log: `phone`, `business_id`, `sent_at`
- UNIQUE (`business_id`, `phone`); 24h cross-business limit enforced in the service

## Relations (summary)

```
users 1─* sessions
users 1─* businesses (owner)
businesses 1─* services, staff, schedule_rules, schedule_breaks, documents, gallery
staff *─* services (staff_services)
businesses 1─* bookings *─1 users (customer)
bookings 1─* booking_items
bookings 1─1 payments
bookings 1─* refunds
bookings 1─* ledger_entries
businesses 1─* ledger_entries, settlement_records, settlement_requests
users 1─* favorites, reviews, referral_coupons
campaigns 1─* campaign_redemptions
packages 1─* business_packages
```

## Counters

`businesses.rating` and `businesses.review_count` are updated in the same transaction as review
insert or hide/unhide. Discovery and home never recompute them from a full review scan.
