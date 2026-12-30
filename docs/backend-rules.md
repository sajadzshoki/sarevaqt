# Backend rules (Sar Vaght)

Product rules stay in `booking-rules.md` and `data-model.md`. Never invent money, refund, permission or privacy rules: ask.
B0 design: [backend/schema.md](backend/schema.md), [backend/api.md](backend/api.md).

## Stack
- `server/` folder in the same repo. NestJS, TypeScript strict, PostgreSQL, Prisma (versioned migrations).
- Redis: OTP and rate limits. Nothing else until a need is shown.
- Object storage: S3-compatible, behind one small `ObjectStorage` interface. Implement in B3b (D162).
- Docker Compose for local Postgres, Redis, and (from B3b) the local S3 server. Vitest or Jest; integration tests run on a real Postgres.

## Do NOT add
Microservices, GraphQL, CQRS, event sourcing, Kafka/RabbitMQ, Kubernetes, generic repository layers,
abstractions with a single implementation. A new dependency needs a one-line reason in `decisions.md`.

## Structure
- One module per domain: `controller` (HTTP only), `service` (rules), Prisma for data.
- Validate every input with a schema; reject unknown fields.
- One error shape: `{ error: { code, message } }`, codes exactly as the frontend expects. Never leak stack traces or SQL.
- The frontend types and `src/services/*/api.ts` are the starting contract. If the contract must change, update `data-model.md` and the client in the same task.

## Database
- UTC `timestamptz` in the DB; Asia/Tehran only for schedule and day logic. Money is integer Toman (`bigint`).
- Constraints live in the DB too: foreign keys, unique, check, not null.
- Index every foreign key and every frequent filter/sort column.
- No N+1: never query inside a loop; load related rows with `include` or one `IN (...)` query. Log query counts in dev and check list endpoints.
- Select only needed columns.
- Booking conflicts must be impossible at DB level: a PostgreSQL exclusion constraint (`btree_gist`, `tstzrange`, `[)`) per resource, covering active and held bookings. Add it with a raw SQL migration. Test with concurrent requests.
- Multi-step writes (booking, payment, cancel, refund) run in one transaction. No external HTTP call inside a transaction.
- Ledger rows are append-only. Booking snapshots are never rewritten.
- Records with financial history are never hard-deleted.

## Lists and counts
- Every list is paginated: default 15, max 50, with `total` and `hasMore`.
- Sorting uses an allow-list of fields and always ends with `id` as tie-breaker.
- Filtering, sorting and counting happen in the DB, never in JavaScript after loading all rows.
- `rating`, `reviewCount` and similar hot counters are stored columns, updated in the same transaction.

## Cache
- No cache by default. Add one only for a measured slow read (candidates: categories, locations, home).
- Every cache entry has a TTL and a named invalidation point.
- Never cache permissions, money, or the slot check used to create a booking.

## Security
- Identity, role, price, deposit and discount come from the server, never from the request body.
- Every endpoint is private unless marked public. Check ownership on every record (business owns it, staff only own, customer only own). Write a test that another user is refused.
- Public responses use explicit field lists (phone and exact address follow the privacy rule in `data-model.md`).
- OTP: cryptographically random, stored as HMAC with a server secret, expires in 2 minutes, single use, max 5 attempts. A new code invalidates earlier unused codes for that phone and purpose. Each verify increments `attempt_count` before the code is compared. Rate limit by phone and by IP, with a daily SMS cap. Fixed test code only in dev, and the server refuses to start in production with it enabled.
- Passwords: argon2id. Increment login and `currentPassword` attempt counters atomically before verifying; reset the phone/user counter and decrement the IP counter on success.
- Sessions: random opaque token, only its hash stored, expiry and logout-all. Verified-phone guest sessions last 15 minutes. Changing the password revokes every other session. Web: HttpOnly Secure cookie, `SameSite=Lax`, CSRF on cookie sessions. Android: Bearer token in secure storage.
- Fail closed: refuse to start if `NODE_ENV` is missing or not exactly `development`, `test`, or `production`. Seed test users only when `SEED_DEV_USERS=1`. Production has no default secrets or localhost CORS origins. `TRUST_PROXY` is a hop count so rate limits cannot be bypassed with a spoofed forwarded header.
- Production web and API are same-origin (`/api` behind a reverse proxy) (D159).
- Admin: password plus OTP, shorter session, every change written to an audit log.
- Uploads (D162, B3b): S3-compatible storage; env holds endpoint, keys and bucket names. Public bucket: logos, covers, gallery, avatars, category images. Private bucket: licenses and receipts, only after a permission check, with 5-minute signed GET URLs. DB stores object keys only — never data URLs or full URLs. Check real file type and size, re-encode and resize images, strip EXIF, random names. After the new key is committed, delete the replaced object. Do not use archived MinIO community edition. Local-dev server: SeaweedFS. Production provider is deferred until near deploy (OQ-26).
- CORS allow-list, security headers, body size limit, HTTPS only.
- Secrets only in env vars; commit `.env.example`, never `.env`. Dev loads the repo-root `.env`; real env vars win. Never log OTPs, tokens, passwords, card or IBAN numbers, or query strings; mask phones.

## SMS (Kavenegar)
- Send OTP with the Verify Lookup service (`verify/lookup`) and an approved template, not plain send.
- Call it only from the server, behind one small `SmsSender` interface; dev and tests use a fake that sends nothing.
- `KAVENEGAR_API_KEY` and template names come from env. The key is part of the request URL, so never log that URL.
- Set a timeout, check the response status, and return a clear error code if sending fails.
- The app already reads OTPs automatically: check `src/lib/otp.ts` and make the templates match it (Android SMS Retriever needs the app hash; Web OTP needs a `@domain #code` last line).

## Payments
- Server computes the amount. Success is decided only by server-side verification with the gateway, never by the redirect URL.
- Callbacks are idempotent: the same callback twice changes nothing.
- A payment that succeeds after the hold expired must not double-book: record it and follow the refund rule (ask if undefined).
- Compare the verified amount with the expected amount (watch Rial/Toman conversion).

## Jobs and notifications
- SMS and push are sent after the transaction commits. A failed send never fails the booking.
- Use an outbox table with retry. Add a queue library only if this is not enough.

## Done means
Typecheck, lint and tests pass; migration runs on an empty DB; permission and validation tests exist;
the frontend client for this domain works in `dev:api`; `progress.md` updated.
Report to the owner in short Persian: what was built, how to test it by hand, what is still open.

## Phases (stop after each and wait for approval)
- B0 Docs only: DB schema, API contract compared with the frontend clients, gaps, open questions.
- B1 Foundation: server, DB, errors, logging, health check, CI; one shared frontend HTTP client (base URL, auth, error codes).
- B2 Auth, sessions, roles, profile.
- B3 Locations, categories, businesses, services, approval, uploads, search.
- B4 Schedules, availability, booking, manual booking.
- B5 Payment, cancellation, refund, commission, ledger, settlement.
- B6 Reviews, favorites, notifications, referrals, campaigns, packages, rest of admin.
- B7 Deploy, backups with a tested restore (database and object storage), monitoring, security review, load test of availability and search.

Each phase from B2 on ships server endpoints AND connects the frontend for that domain.
