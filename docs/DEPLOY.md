# Deploying NEXUS

The frontend is already on Vercel. With no backend it runs in demo mode: the catalog, cart and wishlist work from a bundled snapshot. For accounts, checkout and the admin panel, the backend (Laravel API + MySQL) has to run on a server too. This guide uses [Railway](https://railway.app), which runs Laravel and MySQL with no server setup. Render or any PHP host works the same way.

## 1. Backend on Railway

1. Sign in to Railway with GitHub and click **New Project → Deploy from GitHub repo → NEXUS**.
2. Open the new service → **Settings**:
   - **Root Directory**: `backend`
   - **Custom Start Command**: `php artisan migrate --force && php artisan db:seed --force && php artisan serve --host=0.0.0.0 --port=$PORT`
3. In the project, click **New → Database → MySQL**.
4. Open the backend service → **Variables** and add:

   | Variable | Value |
   |---|---|
   | `APP_NAME` | `NEXUS` |
   | `APP_ENV` | `production` |
   | `APP_DEBUG` | `false` |
   | `APP_KEY` | run `php artisan key:generate --show` locally and paste the result |
   | `APP_URL` | the backend's Railway URL, e.g. `https://nexus-backend.up.railway.app` |
   | `FRONTEND_URL` | `https://nexus-store-mu.vercel.app` |
   | `DB_CONNECTION` | `mysql` |
   | `DB_HOST` | `${{MySQL.MYSQLHOST}}` |
   | `DB_PORT` | `${{MySQL.MYSQLPORT}}` |
   | `DB_DATABASE` | `${{MySQL.MYSQLDATABASE}}` |
   | `DB_USERNAME` | `${{MySQL.MYSQLUSER}}` |
   | `DB_PASSWORD` | `${{MySQL.MYSQLPASSWORD}}` |
   | `ADMIN_EMAIL` | the admin login you want |
   | `ADMIN_PASSWORD` | a strong password |
   | `MAIL_MAILER` | `log` (or `smtp` with your mail provider's settings to send real emails) |

5. **Settings → Networking → Generate Domain**. Open `https://<your-domain>/api/v1/products`; you should see the products as JSON.

The seeders are safe to run on every deploy: they update the catalog and admin by email/slug instead of duplicating them.

## 2. Point the frontend at it

1. Vercel → **nexus-store** project → **Settings → Environment Variables**.
2. Add `VITE_API_URL` = `https://<your-railway-domain>/api/v1` for **Production**.
3. **Deployments → ⋯ → Redeploy** (environment variables are read at build time).

Open the live site: the demo banner is gone, and products, login, checkout and the admin panel (`/admin`) now come from the real API.

## Notes

- Uploaded product images are stored on the server's disk. On Railway, add a **Volume** mounted at `/app/public/images/products/uploads` or use S3 if you need them to survive redeploys; the 20 seeded products ship with the code.
- Online payments are disabled (`SHOP_PAYMENT_METHODS=cod`). Add a gateway integration before enabling others.
