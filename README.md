<div align="center">

# NEXUS

**A complete e-commerce store for premium tech accessories, built for Pakistan.** A React storefront and a Laravel REST API with accounts, cart, wishlist, coupons, Cash on Delivery checkout, order tracking and PDF invoices.

[![Frontend](https://github.com/saad-dev-1/NEXUS/actions/workflows/frontend.yml/badge.svg)](https://github.com/saad-dev-1/NEXUS/actions/workflows/frontend.yml)
[![Backend](https://github.com/saad-dev-1/NEXUS/actions/workflows/backend.yml/badge.svg)](https://github.com/saad-dev-1/NEXUS/actions/workflows/backend.yml)
![React](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=white)
![Laravel](https://img.shields.io/badge/Laravel-12-ff2d20?logo=laravel&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind-3-38bdf8?logo=tailwindcss&logoColor=white)

### [**Live demo → nexus-store-mu.vercel.app**](https://nexus-store-mu.vercel.app)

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

## Features

**For shoppers**
- **Catalog**: 20 products in 6 categories, with search, category filters, sorting by price or name, and shareable filter URLs
- **Product pages**: image gallery, sale prices, live stock status, feature highlights, star ratings and reviews, related and recently viewed products
- **Cart**: works without an account (saved in the browser) and moves into the account on login; quantities are capped by real stock
- **Wishlist**: heart any product; a guest wishlist syncs to the account on login
- **Checkout**: saved address book, Pakistani mobile validation, city suggestions, coupon codes, free delivery above Rs. 2,999
- **Orders**: order history, progress timeline, cancel while pending, PDF invoice download, WhatsApp help with the order number
- Fully responsive, keyboard accessible, respects reduced motion, lazy-loaded pages, SEO meta and product structured data

**Under the hood (backend)**
- REST API under `/api/v1` with Laravel Sanctum token auth and one consistent JSON shape: `{ success, message, data }`
- Checkout runs in a database transaction: rows are locked, stock is checked and reduced, the coupon is counted and the cart is cleared, all or nothing
- Cancelling an order puts the stock back and releases the coupon
- Coupons with percentage or fixed discounts, minimum order, maximum discount, usage limits and expiry
- One review per customer per product, marked "verified purchase" when they received it
- Rate limits on login, registration and ordering; customers can only see their own orders
- Idempotent catalog seeder, 15 feature tests, Pint code style and GitHub Actions for both apps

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

**Backend** (PHP 8.3, Composer, MySQL):

```bash
cd backend
composer install
cp .env.example .env        # set your DB credentials
php artisan key:generate
php artisan migrate --seed  # 6 categories, 20 products, 2 coupons
php artisan serve           # http://localhost:8000
```

**Frontend** (Node 20+):

```bash
cd frontend
npm install
cp .env.example .env        # VITE_API_URL=http://localhost:8000/api/v1
npm run dev                 # http://localhost:5173
```

Try the coupons `WELCOME10` (10% off above Rs. 1,000) and `FLAT500` (Rs. 500 off above Rs. 3,000).

**Tests**

```bash
cd backend && php artisan test
cd frontend && npm run lint && npm run build
```

## API overview

| Area | Endpoints |
|---|---|
| Catalog | `GET /categories`, `GET /products?category=&search=&sort=&featured=`, `GET /products/{slug}`, `GET /products/{slug}/reviews` |
| Auth | `POST /register`, `POST /login`, `POST /logout`, `GET/PUT /profile` |
| Cart | `GET /cart`, `POST /cart/add`, `PUT/DELETE /cart/items/{id}`, `DELETE /cart` |
| Checkout | `POST /coupons/validate`, `GET/POST/PUT/DELETE /addresses`, `POST /orders` |
| Orders | `GET /orders`, `GET /orders/{id}`, `POST /orders/{id}/cancel`, `GET /orders/{id}/track`, `GET /orders/{id}/invoice` |
| Customer | `GET /wishlist`, `POST /wishlist/toggle`, `POST /reviews`, `GET /my-reviews` |

## Want a store like this?

I build custom online stores and web apps: storefront, admin, payments and deployment. If you want NEXUS for your own brand, or something similar, get in touch.

- Email: sa1717595@gmail.com
- GitHub: [saad-dev-1](https://github.com/saad-dev-1)

<sub>Product photos come from Unsplash and Pexels under their free licenses. Product names and prices are sample data.</sub>
