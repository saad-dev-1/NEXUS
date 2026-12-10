<div align="center">

# NEXUS

**A complete e-commerce store for premium tech accessories, built for Pakistan.** A React storefront and a Laravel REST API with accounts, cart, wishlist, coupons, Cash on Delivery checkout, order tracking and PDF invoices.

[![Frontend](https://github.com/saad-dev-1/NEXUS/actions/workflows/frontend.yml/badge.svg)](https://github.com/saad-dev-1/NEXUS/actions/workflows/frontend.yml)
[![Backend](https://github.com/saad-dev-1/NEXUS/actions/workflows/backend.yml/badge.svg)](https://github.com/saad-dev-1/NEXUS/actions/workflows/backend.yml)
![React](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=white)
![Laravel](https://img.shields.io/badge/Laravel-12-ff2d20?logo=laravel&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind-3-38bdf8?logo=tailwindcss&logoColor=white)

### [**Live demo → nexus-store-mu.vercel.app**](https://nexus-store-mu.vercel.app)

<sub>The live demo runs the full store: create an account, place a Cash on Delivery order and download its PDF invoice. Try the coupon <code>WELCOME10</code>. To see the admin panel, press <b>Try the admin demo</b> on the login page: a read-only store admin with two weeks of sample orders.</sub>

</div>

![NEXUS home page](docs/screenshots/home.png)

## Why I built it

Most small stores in Pakistan take orders on WhatsApp and get paid in cash at the door. NEXUS is what such a store looks like as a real online shop: a fast, dark, premium storefront, Cash on Delivery checkout with Pakistani addresses and phone numbers, and WhatsApp help on every order. It is a full product, frontend and backend, that a business could launch with its own catalog.

## Screenshots

| Shop | Product |
|---|---|
| ![Shop with category filters](docs/screenshots/shop.png) | ![Product page](docs/screenshots/product.png) |

![Top picks on the home page](docs/screenshots/home-picks.png)

<p align="center">
  <img src="docs/screenshots/mobile-home.png" width="30%" alt="Home on mobile" />
  <img src="docs/screenshots/mobile-shop.png" width="30%" alt="Shop on mobile" />
  <img src="docs/screenshots/mobile-product.png" width="30%" alt="Product on mobile" />
</p>

**Admin panel**

![Admin dashboard with revenue chart and low-stock alerts](docs/screenshots/admin-dashboard.png)

| Orders | Products |
| --- | --- |
| ![Order management](docs/screenshots/admin-orders.png) | ![Product management](docs/screenshots/admin-products.png) |

## Features

**For shoppers**
- **Catalog**: 20 products in 6 categories, with search, category filters, sorting by price or name, and shareable filter URLs
- **Product pages**: image gallery, sale prices, live stock status, feature highlights, star ratings and reviews, related and recently viewed products
- **Cart**: works without an account (saved in the browser) and moves into the account on login; quantities are capped by real stock
- **Wishlist**: heart any product; a guest wishlist syncs to the account on login
- **Checkout**: saved address book, Pakistani mobile validation, city suggestions, coupon codes, free delivery above Rs. 2,999
- **Orders**: order history, progress timeline, cancel while pending, PDF invoice download, WhatsApp help with the order number
- **Accounts**: sign up, log in, edit profile, change password, and reset a forgotten password by email
- **Emails**: order confirmation with the full receipt and a tracking link
- **Newsletter**: sign up from the home page or footer and get a real 10% welcome coupon
- Fully responsive, keyboard accessible, respects reduced motion, lazy-loaded pages, SEO meta and product structured data

**For the store owner (admin panel at `/admin`)**
- **Dashboard**: revenue, orders waiting to be confirmed, customers, a 14-day revenue chart, low-stock alerts and recent orders
- **Orders**: filter by status, search by order number, name or phone, and move orders through confirmed → shipped → delivered (or cancel, which puts the stock back). Delivered COD orders are marked paid.
- **Products**: add, edit and delete products, set sale prices, stock and featured status, and upload images
- **Admin demo** (`DEMO_ENABLED=true`): one click on the login page opens a read-only admin with a two-hour token. It sees only sample orders and customers, never what real visitors typed at checkout, and its sample orders rebuild themselves once a day so the dashboard stays current.

**Under the hood (backend)**
- REST API under `/api/v1` with Laravel Sanctum token auth and one consistent JSON shape: `{ success, message, data }`
- Checkout runs in a database transaction: rows are locked, stock is checked and reduced, the coupon is counted and the cart is cleared, all or nothing
- Cancelling an order puts the stock back and releases the coupon
- Coupons with percentage or fixed discounts, minimum order, maximum discount, usage limits and expiry
- One review per customer per product, marked "verified purchase" when they received it
- Rate limits on login, registration and ordering; customers can only see their own orders
- Admin routes behind an `is_admin` check; password reset links that expire and log out other sessions
- Idempotent seeders, 27 feature and unit tests, Pint code style and GitHub Actions for both apps

## Tech stack

| Frontend | Backend |
|---|---|
| React 19, Vite 8 | Laravel 12, PHP 8.3 |
| Tailwind CSS 3, Framer Motion | MySQL 8 (SQLite for tests) |
| React Router 7, Axios | Laravel Sanctum |
| Context API (auth, cart, wishlist, toasts) | DomPDF invoices |
| Vercel | PHPUnit, Pint |

## Project structure

```
NEXUS/
├── frontend/   React storefront (Vite)
├── backend/    Laravel REST API
├── docs/       screenshots
└── .github/    CI for both apps
```

## Run it locally

You run two apps side by side: the **backend** (Laravel API on port 8000) and the **frontend** (React on port 5173). The frontend gets all its products, carts and orders from the backend.

### 1. What you need

| Tool | Version | Check with |
|---|---|---|
| PHP | 8.2 or newer (8.3 recommended) | `php -v` |
| Composer | 2.x | `composer -V` |
| MySQL | 8.x (MariaDB 10.6+ also works) | `mysql --version` |
| Node.js | 20 or newer | `node -v` |
| Git | any | `git --version` |

**On Windows**, the easiest way to get PHP, Composer and MySQL is [Laragon](https://laragon.org/download/) (or XAMPP). Install it, press **Start All**, and use the Laragon terminal for the commands below. Node.js comes from [nodejs.org](https://nodejs.org).

**On macOS**: `brew install php composer mysql node` then `brew services start mysql`.

### 2. Get the code

```bash
git clone https://github.com/saad-dev-1/NEXUS.git
cd NEXUS
```

### 3. Start the backend

Create an empty database called `nexus_db` first (Laragon: **Database** button → HeidiSQL → right-click → Create new → Database; or run `mysql -u root -e "CREATE DATABASE nexus_db"`).

```bash
cd backend
composer install
cp .env.example .env          # Windows CMD: copy .env.example .env
php artisan key:generate
```

Open `backend/.env` and check the database lines. The defaults match Laragon and XAMPP (user `root`, no password):

```env
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=nexus_db
DB_USERNAME=root
DB_PASSWORD=
```

Then create the tables, load the 20 products and start the server:

```bash
php artisan migrate --seed    # 6 categories, 20 products, 2 coupons
php artisan serve             # → http://localhost:8000
```

Check it works: open <http://localhost:8000/api/v1/products> in the browser. You should see JSON with the products.

### 4. Start the frontend

Open a **second terminal** (keep the backend running in the first one):

```bash
cd frontend
npm install
cp .env.example .env          # Windows CMD: copy .env.example .env
npm run dev                   # → http://localhost:5173
```

`frontend/.env` holds one line, the address of the backend:

```env
VITE_API_URL=http://localhost:8000/api/v1
```

**Admin panel:** log in at <http://localhost:5173/login> with `admin@nexus.test` / `nexus-admin-2026` (set your own with `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `backend/.env` before seeding), then open **Admin panel** from the account menu.

**Emails** (order confirmation, password reset) are written to `backend/storage/logs/laravel.log` locally. Set the `MAIL_*` variables to send real ones.

Open <http://localhost:5173>. Create an account, add products to the cart and place a Cash on Delivery order. Try the coupons `WELCOME10` (10% off above Rs. 1,000) and `FLAT500` (Rs. 500 off above Rs. 3,000).

### 5. Run the tests

```bash
cd backend && php artisan test               # 27 tests, uses an in-memory SQLite database
cd frontend && npm run lint && npm run build
```

### Troubleshooting

| Problem | Fix |
|---|---|
| The shop shows no products | The backend is not running, or `VITE_API_URL` is wrong. Start `php artisan serve` and restart `npm run dev` after changing `.env`. |
| `SQLSTATE[HY000] [1049] Unknown database 'nexus_db'` | Create the `nexus_db` database (step 3). |
| `SQLSTATE[HY000] [2002]` / connection refused | MySQL is not running. In Laragon press **Start All**. |
| `could not find driver` | Enable `pdo_mysql` (and `pdo_sqlite` for tests) in your `php.ini`. Laragon has them on by default. |
| Product images don't load | Images are served by the backend from `backend/public/images`, so the backend must be running on the URL in `APP_URL`. |
| Port 8000 or 5173 is busy | `php artisan serve --port=8001` and update `VITE_API_URL`; or `npm run dev -- --port 5174`. |
| Reset all data | `php artisan migrate:fresh --seed` (deletes everything and reloads the catalog). |

## Deploying

Both apps run on Vercel: the frontend from `frontend`, and the API from `backend` on the `vercel-php` runtime with a Neon Postgres database. See [docs/DEPLOY.md](docs/DEPLOY.md) for the step-by-step setup and its limits. A host with an always-on PHP server and MySQL works too.

**Demo mode.** A production build with no `VITE_API_URL` runs as a static preview: catalog requests are answered from a bundled snapshot (`frontend/src/demo/catalog.json`), the cart and wishlist work as a guest, and anything that needs the API shows a short notice. Set `VITE_DEMO_MODE=true` to force it in any build.

## API overview

| Area | Endpoints |
|---|---|
| Catalog | `GET /categories`, `GET /products?category=&search=&sort=&featured=`, `GET /products/{slug}`, `GET /products/{slug}/reviews` |
| Auth | `POST /register`, `POST /login`, `POST /logout`, `GET/PUT /profile` |
| Cart | `GET /cart`, `POST /cart/add`, `PUT/DELETE /cart/items/{id}`, `DELETE /cart` |
| Checkout | `POST /coupons/validate`, `GET/POST/PUT/DELETE /addresses`, `POST /orders` |
| Orders | `GET /orders`, `GET /orders/{id}`, `POST /orders/{id}/cancel`, `GET /orders/{id}/track`, `GET /orders/{id}/invoice` |
| Customer | `GET /wishlist`, `POST /wishlist/toggle`, `POST /reviews`, `GET /my-reviews` |
| Marketing | `POST /newsletter` (returns the welcome coupon) |
| Password | `POST /forgot-password`, `POST /reset-password` |
| Admin | `GET /admin/dashboard`, `GET/POST /admin/products`, `POST/DELETE /admin/products/{id}`, `GET /admin/orders`, `PATCH /admin/orders/{id}/status` |

## Want a store like this?

I build custom online stores and web apps: storefront, admin, payments and deployment. If you want NEXUS for your own brand, or something similar, get in touch.

- Email: sa1717595@gmail.com
- GitHub: [saad-dev-1](https://github.com/saad-dev-1)

<sub>Product photos come from Unsplash and Pexels under their free licenses. Product names and prices are sample data.</sub>
