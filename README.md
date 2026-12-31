# سر وقت — local run

Short guide for running the app on this machine. Mock credentials are test-only.

## 1. UI without the backend (mock)

Uses local sample data. No Docker, database, or `.env`.

```sh
npm ci
npm run dev
```

Open the URL Vite prints (usually `http://localhost:5173`). OTP is `1234`.

| Role | Phone | Extra |
|---|---|---|
| Customer | `09120000001` | — |
| Owner | `09120000002` | — |
| Staff | `09120000003` | — |
| Admin | `09120000004` | password `admin-test`, then OTP `1234` |

Admin panel: `/admin/login`.

## 2. UI connected to the local backend

Needs Docker Desktop, Node, and a repo-root `.env`.

```sh
npm ci
copy .env.example .env
docker compose up -d
npm ci --prefix server
cd server
npx prisma generate
npx prisma migrate deploy
cd ..
npm run dev:server
```

In a second terminal:

```sh
npm run dev:api
```

- API: `http://127.0.0.1:3000/api/health` should return `ok`.
- App: the URL from `dev:api`.
- Same test phones as mock. With `DEV_FIXED_OTP=1`, OTP is `1234`.
- Prisma CLI reads the **repo-root** `.env`. Do not add a second `server/.env`.
- Real environment variables override `.env`.

`dev:api` currently covers auth, profile, catalog reads/writes, and admin business/category review. Booking, payments, and several owner/admin pages still wait for later backend phases.

## 3. `.env` values

Copy `.env.example`. For local work the important ones are:

| Variable | Local value | Meaning |
|---|---|---|
| `NODE_ENV` | `development` | Must be `development`, `test`, or `production` |
| `DATABASE_URL` | from `.env.example` | Postgres from Docker Compose |
| `REDIS_URL` | from `.env.example` | Redis from Docker Compose |
| `SESSION_SECRET` | any local string | Session signing |
| `SEED_DEV_USERS` | `1` | Creates the test users above |
| `DEV_FIXED_OTP` | `1` | OTP is always `1234` |
| `PORT` | `3000` | API port |
| `CORS_ORIGINS` | localhost Vite URLs | Allowed browser origins |
| `VITE_API_BASE_URL` | empty | Empty = same-origin `/api` (Vite proxy) |
| `KAVENEGAR_API_KEY` | empty locally | Real SMS later; leave empty in dev |

Do not set `DEV_FIXED_OTP=1` or `SEED_DEV_USERS=1` in production.

## 4. Checks

```sh
npx tsc --noEmit
npx eslint .
npx vitest run
npm run test:server
npm run build:preview
```

`build:preview` is mock. `npm run build` is the API web build.
