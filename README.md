# Maallzon

Online shop for energy drinks and snacks: storefront + admin panel (`/admin`).
Next.js 16 · Prisma 7 · Postgres (Neon) · Vercel Blob for admin image uploads.

## Run locally

```bash
cp .env.example .env      # fill in DATABASE_URL (Postgres), SESSION_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD
npm install
npx prisma migrate deploy
npm run seed              # catalogue, settings, owner login (+ demo orders unless SEED_DEMO=0)
npm run dev
```

`npm run seed` wipes the database. It refuses to run if orders already exist unless `SEED_FORCE=1`.
Use `SEED_DEMO=0` to seed only the catalogue and the owner account (what the live site uses).

## Deploy (Vercel)

- Every push to `main` deploys. `npm run build` applies pending migrations (`prisma migrate deploy`) first.
- Required env vars: `DATABASE_URL`, `DATABASE_URL_UNPOOLED` (set by the Neon integration),
  `SESSION_SECRET`, `BLOB_READ_WRITE_TOKEN` (set by the Blob store).
- The owner account is created by the seed (`ADMIN_EMAIL` / `ADMIN_PASSWORD` in the local `.env`),
  not by the deployment.
