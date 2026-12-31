# Bazar Tracker (বাজার ট্রেকার) — Frontend

A modern, Bengali-first web platform to monitor, compare, and track daily market prices of essential commodities across Bangladesh. Built with **Next.js 16**, **React 19**, **TypeScript**, **Tailwind CSS v4**, **Better Auth**, and **MongoDB**.

> **Backend API:** This frontend connects to [`BTT-S` (Bazar Tracker Server)](https://github.com/NaFiSaNoOrCSTU/Bazar-Tracker-server) via `NEXT_PUBLIC_API_URL`.

## Features

- **Live Price Ticker, Risers & Fallers:** Scrolling ticker plus auto-sorted top 6 rising and top 6 falling commodities.
- **Search, Filter & Sorting:** Instant search by Bengali name, slug, or category; trend filters (`সব`, `দাম বেড়েছে`, `দাম কমেছে`); price sorting (low-to-high / high-to-low).
- **Category & Market Breakdown:** 8 essential categories (`চাল`, `ডাল`, `তেল`, `সবজি`, `মাছ`, `মাংস`, `ডিম-দুধ`, `মসলা`) with market-wise min, max, and average comparison table.
- **Last-Updated Timestamps:** Localized `bn-BD` (`Asia/Dhaka`) update times shown on the homepage, product detail page, and admin table.
- **Authentication & Profile (`Better Auth`):** Email/Password and Google OAuth, route protection via `proxy.ts`, JWT/JWKS token issuance, display-name update, and account management.
- **Favourites & Price Alerts:** Save/unsave favourite products, set target price alerts (`below` / `above`), and view live `triggered` status on `/profile`.
- **Wrong Price Reports:** Users can report inaccurate prices directly from product pages; admins review, resolve, dismiss, or delete reports from `/admin`.
- **Admin Panel (`/admin`):** Role-based (`role: "admin"`) dashboard with live KPI stats, auto-refresh toggle (30s), quick inline price edit, full CRUD form, JSON bulk upsert (up to 500 items), and Reports review tab.

## Tech Stack

- Next.js 16 (App Router, Turbopack)
- React 19 & TypeScript 5
- Tailwind CSS v4 (forced light theme)
- Better Auth (Email/Password, Google OAuth, `admin` & `jwt` plugins)
- MongoDB Atlas
- react-hot-toast & react-icons

## Environment Variables (`.env`)

```env
MONGODB_URL=mongodb+srv://...
DB_NAME=bazar-tracker
BETTER_AUTH_SECRET=<random-32+-char-secret>
BETTER_AUTH_URL=http://localhost:3000
GOOGLE_CLIENT_ID=<google-oauth-client-id>
GOOGLE_CLIENT_SECRET=<google-oauth-client-secret>
NEXT_PUBLIC_API_URL=http://localhost:5000
```

## Local Development

```bash
npm install
npm run dev
```

Build & type-check:

```bash
npx tsc --noEmit
npm run build
```

## Project Context

- **University:** Chandpur Science and Technology University
- **Department:** Computer Science and Engineering
- **Course:** CSE 3206 — Software Engineering Sessional
- **Author:** Nafisa Noor (ID: B220101001, Batch: 2022-23)
