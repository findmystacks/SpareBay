# SpareBay

Spare space for faster deliveries. A Bengaluru micro-warehouse marketplace connecting local businesses that need short-term parcel/inventory storage with store owners who have spare capacity (demo app; no real payments).

## Tech Stack

- **Framework & Routing:** TanStack Start, TanStack Router, React 19, TypeScript
- **Data & State:** TanStack Query, Zod validation
- **Styling & UI:** Tailwind CSS v4, Radix UI, Lucide Icons, Sonner
- **Backend & Auth:** Supabase (PostgreSQL, Auth, Row-Level Security, SQL RPCs)
- **Maps & Geocoding:** Mapbox GL JS (`mapbox-gl`) + Mapbox Geocoding API (`api.mapbox.com`)
- **Tooling & Testing:** Bun, Vite 8, Nitro, Vitest, ESLint, Prettier, Drizzle Kit (schema/migrations)

## Workflow

1. **Store Owner (`/owner`):** Creates a micro-warehouse listing with address lookup (via Mapbox Geocoding) or manual coordinates, capacity units, and daily/weekly/monthly pricing. New listings start as `pending` verification.
2. **Admin (`/admin`):** Reviews platform KPIs and approves (`verified`) or rejects (`rejected` with reason) pending listings.
3. **Business (`/search` & `/listing/:id`):** Searches verified open listings on the Mapbox map by radius, dates, units needed, and max daily price, then submits a booking request (`requested`).
4. **Booking Lifecycle (`/owner` & `/bookings`):** Owners approve or reject requests, track payment status (`unpaid`, `paid`, `refunded`), and mark goods collected (`active`). Businesses can cancel before the start date (`cancelled`).

## Pages

- `/` — Landing page
- `/auth` — Sign in / create account (business or owner roles)
- `/search` — Mapbox search with filters, coral markers, and "Search this area"
- `/listing/:id` — Listing details and booking request form
- `/owner` — Listing editor, pause/reopen controls, and incoming booking requests
- `/bookings` — Business bookings and cancellation controls
- `/admin` — Platform KPIs and listing verification queue

## Demo Accounts

Sign in at `/auth` using the demo cards or credentials below (password for all: `SpareBay2026!`):

- **Business:** `business@sparebay.test`
- **Owner:** `owner@sparebay.test`
- **Admin:** `admin@sparebay.test`

## Local Setup

1. **Install dependencies:**
   ```bash
   bun install
   ```
2. **Environment variables:**
   Copy `.env.example` to `.env` and fill in your Supabase and Mapbox values:
   - `SUPABASE_PROJECT_ID`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`
   - `VITE_SUPABASE_PROJECT_ID`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`
   - `VITE_MAPBOX_PUBLIC_TOKEN` (browser map) and `MAPBOX_API_KEY` (server-side address lookup; a `pk.` token works)
   *(Optional: copy `supabase/config.toml.example` to `supabase/config.toml` if using the Supabase CLI.)*
3. **Database schema:**
   Run `drizzle/migrations/0000_sparebay_schema.sql` in your Supabase SQL Editor to create all enums, tables, RLS policies, triggers, and RPC functions.
4. **Start dev server:**
   ```bash
   bun run dev
   ```

## Scripts

- `bun run dev` — Start Vite development server
- `bun run build` — Build production bundle with Vite + Nitro
- `bun run preview` — Preview production build
- `bun run test -- --maxWorkers=2` — Run Vitest unit tests
- `bunx tsc --noEmit` — Run TypeScript typecheck
- `bun run lint` — Run ESLint
- `bun run format` — Format codebase with Prettier
