# Deploying NEXUS

The live demo runs entirely on Vercel's free tier:

| Part | Where | URL |
|---|---|---|
| Frontend (React) | Vercel project `nexus-store`, Root Directory `frontend` | <https://nexus-store-mu.vercel.app> |
| API (Laravel) | Vercel project `nexus-api`, Root Directory `backend`, `vercel-php` runtime | <https://nexus-api-neon.vercel.app> |
| Database | Neon Postgres, connected to `nexus-api` from Vercel → Storage | |

Both projects deploy on every push to `main`.

## How the API runs on Vercel

Vercel has no always-on PHP server, so the API runs as one serverless function:

- `backend/vercel.json` uses the community `vercel-php` runtime for `api/index.php`, serves files in `public/` (product images) directly, and sends every other request to Laravel.
- `backend/api/index.php` hands the request to Laravel's `public/index.php`.
- `bootstrap/app.php` checks for the `VERCEL` variable. If it is set, Laravel keeps storage in `/tmp` (the only writable folder) and trusts Vercel's proxy headers, so URLs come out as `https`.

## Set it up from scratch

1. **API project.** In Vercel, import the repository, set **Root Directory** to `backend`, and set Framework Preset to **Other**.
2. **Database.** Open the API project, then **Storage → Create → Neon**. It adds `DATABASE_URL` (pooled) and `DATABASE_URL_UNPOOLED` (direct).
3. **Environment variables** on the API project (Production):

   | Variable | Value |
   |---|---|
   | `APP_NAME` / `APP_ENV` / `APP_DEBUG` | `NEXUS` / `production` / `false` |
   | `APP_KEY` | output of `php artisan key:generate --show` |
   | `APP_URL` | the API's Vercel URL |
   | `FRONTEND_URL` | the frontend's Vercel URL |
   | `APP_TIMEZONE` | `Asia/Karachi` |
   | `DB_CONNECTION` / `DB_URL` | `pgsql` / the **unpooled** connection string (see Notes) |
   | `CACHE_STORE` / `SESSION_DRIVER` / `QUEUE_CONNECTION` | `database` / `array` / `sync` |
   | `MAIL_MAILER` | `log`, or `smtp` with your mail provider's settings |
   | `LOG_CHANNEL` / `LOG_LEVEL` | `stderr` / `warning` |
   | `DEMO_ENABLED` | `true` to offer the read-only admin demo on the login page |
   | `APP_CONFIG_CACHE`, `APP_EVENTS_CACHE`, `APP_PACKAGES_CACHE`, `APP_ROUTES_CACHE`, `APP_SERVICES_CACHE` | `/tmp/config.php`, `/tmp/events.php`, `/tmp/packages.php`, `/tmp/routes.php`, `/tmp/services.php` |

4. **Create the tables and the catalog** once, from your machine. PHP needs the `pdo_pgsql` extension; on Laragon add `-d extension=pdo_pgsql`. The variables you set on the command line take priority over your local `.env`:

       DB_CONNECTION=pgsql DB_PORT=5432 DB_URL="<unpooled connection string>" \
       ADMIN_EMAIL="<admin email>" ADMIN_PASSWORD="<strong password>" \
       php artisan migrate --force --seed

5. **Deploy** (push to `main`, or Redeploy), then open `https://<api-url>/api/v1/products` to check that the products come back as JSON.
6. **Frontend.** On the `nexus-store` project, set `VITE_API_URL` to `https://<api-url>/api/v1` and redeploy. Vite reads environment variables at build time.

## Notes

- **Use the unpooled connection string.** Through Neon's pooler, Laravel's database cache (used by rate limiting on login and register) fails inside a transaction with `SQLSTATE[25P02]`. The direct connection works, and its limits are more than enough for a demo.
- **Image uploads are off on Vercel.** The function cannot keep files, so the admin panel refuses new images with a clear message. The 20 seeded products ship with their images. To allow uploads, store them on S3 or a similar service.
- **Emails are written to the log** (`MAIL_MAILER=log`) until an SMTP provider is set.
- **Cold starts:** the first request after a quiet period takes a second or two longer.
- **Online payments are disabled** (`SHOP_PAYMENT_METHODS=cod`). Add a payment gateway before enabling others.
- **For a real store**, a host with an always-on PHP server and lasting disk (Railway, Render or a VPS, with MySQL or Postgres) is the better fit. The code runs on both databases. Set `DB_CONNECTION` and the `DB_*` variables, and run the same migrate and seed command.
- **Demo mode:** a frontend build with no `VITE_API_URL` (or with `VITE_DEMO_MODE=true`) still works as a static preview from `frontend/src/demo/catalog.json`.
