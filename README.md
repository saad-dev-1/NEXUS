# NEXUS

A dark-themed e-commerce store for premium tech accessories in Pakistan, built with React and Tailwind on top of a REST API backend. Cash on Delivery, online payments, accounts, orders and WhatsApp support.

**Live Demo:** https://nexus-store-mu.vercel.app

## Why I Built This

Got tired of building todo apps. Wanted something with real complexity: cart state, auth, checkout, orders. E-commerce has all of it.

I'm from Pakistan, where most small stores take orders on WhatsApp and most customers pay cash on delivery, so the store is built around that.

## Features

- **Shop:** category filters, sorting, search with a full results page, skeleton loading
- **Product page:** image gallery, stock status, customer reviews with star breakdown, write a review, related and recently viewed products
- **Cart:** works for guests (saved in the browser) and moves into the account on login; stock-aware quantity limits
- **Wishlist:** heart any product; guest wishlist syncs to the account on login
- **Checkout:** saved addresses, Pakistani mobile number validation, city suggestions, coupons, COD / JazzCash / card
- **Account:** profile, password change, address book (add, edit, delete, default), order history
- **Orders:** progress timeline, courier tracking info, invoice download, cancel, WhatsApp help
- Toast notifications, protected account pages, per-page titles, lazy-loaded pages, fully responsive

## Tech Stack

- React 19 + Vite 8
- Tailwind CSS v3
- React Router v7
- Framer Motion
- Axios (REST API with Bearer token auth)
- Context API (auth, cart, wishlist, toasts)
- Vercel

## Run Locally

```bash
git clone https://github.com/saad-dev-1/nexus-store.git
cd nexus-store
npm install
```

Create a `.env` file pointing at the backend API:

```
VITE_API_URL=http://localhost:8000/api/v1
```

Then:

```bash
npm run dev     # start the dev server
npm run lint    # check code
npm run build   # production build
```

## Project Structure

```
src/
  components/   UI pieces (product card, reviews, address form, timeline...)
  context/      auth, cart, wishlist and toast state
  pages/        one file per route
  services/     api.js: every backend endpoint
  utils/        product adapter, safe redirects
  data/         siteConfig.js: phone, WhatsApp, shipping rates, announcements
```

Store info (WhatsApp number, shipping threshold, announcements) lives in `src/data/siteConfig.js`. Design tokens (colors, type scale) are in `tailwind.config.js`.

## Contact

Email: sa1717595@gmail.com

GitHub: [saad-dev-1](https://github.com/saad-dev-1)
