# Salem Golf Zone

An interactive, 3D marketing + booking site for Salem Golf Zone indoor golf simulators.
Built with **Next.js 15 (App Router)**, **TypeScript**, **Tailwind CSS v4**, **Framer Motion** and **Three.js / React Three Fiber**.
Bookings, memberships and lesson requests are stored in PostgreSQL by the **Salem Golf Zone API**
(NestJS, in the `Golf-Backend` folder inside this repo). That same API also runs the WhatsApp booking assistant.

## Quick start

Requires **Node.js 18.18+** (Node 20 or 22 recommended). Start the API first (see `Golf-Backend/README.md`), then:

```bash
npm install
cp .env.example .env.local   # Windows PowerShell: copy .env.example .env.local
# NEXT_PUBLIC_API_URL=http://localhost:4000/api
# NEXT_PUBLIC_WHATSAPP_NUMBER=15551234567   (shows the "Book via WhatsApp" buttons)
npm run dev                  # → http://localhost:3000
```

Optional checks:

```bash
npm run lint       # ESLint (next/core-web-vitals + next/typescript)
npm run typecheck  # TypeScript, no emit
```

## Production (VPS + PM2)

The site now runs as a regular Next.js server (`output: "export"` has been removed):

```bash
npm ci
npm run build      # NEXT_PUBLIC_* values are baked in here
npm start          # next start on :3000
```

`Golf-Backend/ecosystem.config.js` starts both the API and this site under PM2.

## Repository layout

```
Golf/                 ← Next.js website (this folder)
  src/ public/ …
  Golf-Backend/       ← NestJS + Prisma API and WhatsApp bot (own package.json, .env, build)
```

Run `npm install` in each folder. The website's `tsconfig.json` and ESLint config exclude `Golf-Backend/`, so each project builds on its own.

## Live content (CMS)

All copy, prices, rooms, opening hours, FAQ and policies come from the API.
- `src/app/layout.tsx` fetches `GET /api/content` on every request (`services/content.ts`) and passes it to `SiteProvider`.
- Components read the values with `useSite()`.
- If the API can't be reached, the built-in defaults in `src/data/siteDefaults.ts` are shown, so the site never breaks.
- Optional: on a VPS, set `INTERNAL_API_URL=http://127.0.0.1:4000/api` so this server-side fetch skips the public internet.

## Accounts & Admin Panel

- `/login`: sign in with an **email or username** and a password, or create a customer account.
  - Customers go straight back to the site.
  - **Admin** accounts get two choices: **Sign in to Admin Panel** or **Continue as User**. If they continue as a user, an "Admin" pill stays in the navbar.
- The Admin Panel has a collapsible left sidebar with these sections:
  - **Dashboard**
  - **Bookings**: all bookings and walk-ins
  - **Simulator Rooms & Pricing**: add, edit or disable rooms; standard and peak rates; capacity; booking length; amenities; photos; club fee; band hours
  - **Website Content**: hero, about and highlights, games, membership, lessons, contact and hours, FAQ and policies, brand and SEO
  - **Memberships and Lesson Inquiries**
  - **WhatsApp & Settings and Users & Roles**
- `/admin` is staff-only. Visitors who are signed out, or signed in as customers, are sent to `/login`. The API checks the role again on every request. The panel has six tabs:
  - **Bookings**: by day, with cancel
  - **Walk-in**: front-desk and phone bookings
  - **Rooms**: online/offline toggle
  - **Memberships**: activate and cancel
  - **Lesson Inquiries**: new or contacted
  - **Users & Roles**: create users or admins, promote or demote, reset passwords
- The first admin comes from `ADMIN_USERNAME` / `ADMIN_EMAIL` / `ADMIN_PASSWORD` in `Golf-Backend/.env` (run `npx prisma db seed`).

## How web and WhatsApp stay in sync

- The guest's **WhatsApp number** is their identity. The booking modal, the membership modal and the
  "My Bookings" lookup all ask for it. Bookings made on WhatsApp therefore show up on the website, and
  the reverse is true too.
- The booking modal loads live availability from `GET /api/availability`, so hours taken on WhatsApp
  are struck through. The final check happens atomically on the server. If someone takes the slot
  first, the guest is asked to pick another time.
- On the review step, the price comes from the API (`POST /api/bookings/quote`). Member pricing is
  applied automatically when the number entered has an active membership.
- The browser stores only the guest's own name, email and number in localStorage, to pre-fill forms,
  plus the Closest-to-Pin best score.

## Pages

| Route | What's on it |
| --- | --- |
| `/` | "Elevate Your Game, Shape Your Swing" 3D hero, Game On / Master Your Swing / Become A Member cards, Simulator Room switcher, "Swing into Precision, Play with Passion" section (600+ Happy clients, 250+ Five Star Reviews) |
| `/lessons/` | Salem Golf Zone Game Analysis, lesson options with amounts hidden, "$" only (Lessons, Private Packages, Group Lessons, Club-Fittings), 3D swing visual, lesson request form (sent to the API) |
| `/games/` | "Book Your Slot, Improve Your Game", Simulator Room #1 / #2 cards, playable Closest to Pin mini game |
| `/memberships/` | $500 Joining Fee one-year membership, Hourly Membership Discount, guest and peak-time benefits, activation modal |

## Pricing used by the booking engine

All values live in `src/data/lounge.ts`; the math is in `calculatePrice()` in `src/services/loungeStorage.ts`.

- Simulator Room #1 and Room #2: $35 / per hour, 2 Players each. Set by `PUBLIC_ROOM` in `src/data/lounge.ts`, which overrides the API rooms on the public site.
  The API still calculates the price that is charged, so keep the rates in Admin → Simulator Rooms & Pricing the same.
- Club rental: +$10 per booking (optional)
- Members ($500 joining fee, one year): **dollars off per hour**: Off Peak $20 · Standard $20 · Peak $15 (never more than the hourly rate)
- Pricing bands: `STANDARD_START_HOUR` (12 PM) and `PEAK_START_HOUR` (5 PM). These hours are **not** published on the reference site, so confirm them with the client.

**Book Activity** (navbar, heroes, footer, room cards) opens the booking modal from any page:
room → date → duration → time slot, with real-time conflict checking (booked slots are disabled),
optional club rental, automatic member discount, the cancellation policy, and a receipt with a booking ID.
**My Bookings** (navbar badge) opens a drawer to view or cancel room bookings and lesson requests.

## Project structure

```
src/
  app/                     # routes (server components that render client views) + globals.css
  components/
    three/                 # HeroGolfStage, SwingArcStage, GolfBall, Trajectory, lazy loaders, error boundary
    ui/                    # TiltCard, Button, Modal, PageHero, SimulatorScreen, AnimatedNumber, Icons, Logo
    booking/               # BookingModal, MyBookingsDrawer
    home/ lessons/ games/ memberships/   # page sections
    layout/                # Navbar, Footer
  context/LoungeContext.tsx  # shared UI state + data synced from the storage service
  services/loungeStorage.ts  # ← the ONLY place that touches persistence
  data/lounge.ts             # bays, plans, clubs, coaches, hours, pricing constants
  types/lounge.ts
```

## Data layer

Every network call goes through `src/services/loungeStorage.ts`:

- `fetchAccount`
- `fetchBookedHours`
- `fetchQuote`
- `createBooking`
- `cancelBooking`
- `activateMembership`
- `cancelMembership`
- `createLessonInquiry`
- `cancelLessonInquiry`

It also handles phone normalisation and the WhatsApp deep link. `LoungeContext` re-fetches the
guest's account after every change and whenever the tab becomes visible again. No other component
talks to the API directly.

The 3D scenes use only procedural geometry (no `.glb` downloads). They load client-side only, sit
inside `<Suspense>`, and fall back to a static placeholder if WebGL isn't available.

## Customising

- **Colors:** `@theme` block in `src/app/globals.css` (`forest-*`, `neon`, `lime`, `sage-*`)
- **All copy, prices, rooms, membership and lesson packages:** `src/data/lounge.ts`
- **Font:** Plus Jakarta Sans via `next/font` in `src/app/layout.tsx`
