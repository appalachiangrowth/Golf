# Salem Golf Zone — API

NestJS + Prisma + PostgreSQL backend for the Salem Golf Zone website (the parent `Golf` folder — this API lives in `Golf/Golf-Backend`) and the WhatsApp booking assistant (Meta WhatsApp Cloud API, Graph API v21.0).

- Web and WhatsApp bookings share one database and one pricing engine. The guest's **WhatsApp number** links their bookings and membership across both.
- Double-booking is impossible. Each booking is created inside a PostgreSQL transaction that holds an advisory lock for that room and date. If two guests reach for the same hour at once, one gets `409 Conflict`.
- Member pricing is worked out hour by hour: **$20/hr** off before 17:00 and **$15/hr** off from 17:00. For example, a booking from 16:00 to 18:00 saves $20 + $15 = **$35**.
- Cancelling less than 3 hours before the start time is flagged as a **late cancellation**, because a 1-hour charge may apply.
- A cron job runs every 15 minutes and sends WhatsApp reminders about 3 hours before each booking.

---

## 1. Quick start (local)

You need **Node 20+** and **PostgreSQL 14+**. On your own machine you can install PostgreSQL from postgresql.org, or run it in Docker:

```bash
docker run -d --name salemgolfzone-db -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=salemgolfzone -p 5432:5432 postgres:16
```

Then:

```bash
cd Golf/Golf-Backend
npm install
cp .env.example .env            # Windows PowerShell: copy .env.example .env
# edit .env → DATABASE_URL, BUSINESS_TIMEZONE, JWT_SECRET, ADMIN_USERNAME/EMAIL/PASSWORD
# (and the WhatsApp values when you have them)

npx prisma migrate dev --name init   # creates / updates all tables (applies every migration in prisma/migrations)
npx prisma db seed                   # rooms #1/#2/#3 ($45/$65/$85) + the admin account from .env — safe to re-run
npm run start:dev                    # http://localhost:4000/api
```

Check that it's running: `http://localhost:4000/api/health` and `http://localhost:4000/api/rooms`.

Then start the website from the parent folder (`cd ..`). Set `NEXT_PUBLIC_API_URL=http://localhost:4000/api` in `Golf/.env.local` and run `npm run dev`.

Sign in at `http://localhost:3000/login` with `ADMIN_USERNAME` (or `ADMIN_EMAIL`) and `ADMIN_PASSWORD`, then choose **Sign in to Admin Panel**.

If the WhatsApp token is empty, the API runs in **dev mode**: every outgoing WhatsApp message is printed to the console instead of being sent, and bookings still work normally.

Other commands: `npm test` (pricing unit tests), `npx prisma studio` (browse the database), `npm run build && npm run start:prod`.

---

## 2. Environment variables

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string. For Supabase, use the **Session pooler** (port 5432) or the direct connection string. |
| `PORT` | API port (default `4000`). |
| `FRONTEND_URL` | Website origin(s) allowed by CORS, separated by commas. It is also used for links inside WhatsApp messages. |
| `BUSINESS_TIMEZONE` | The venue's IANA time zone (e.g. `America/New_York`). Every date and hour is interpreted in this zone. |
| `MAX_ADVANCE_DAYS` | How many days ahead guests can book (default 60). |
| `WHATSAPP_PHONE_NUMBER_ID` | Meta → WhatsApp → API Setup → *Phone number ID*. |
| `WHATSAPP_ACCESS_TOKEN` | A System User permanent token with `whatsapp_business_messaging`. (`WHATSAPP_TOKEN` is accepted too.) |
| `WHATSAPP_VERIFY_TOKEN` | Any secret string. Enter the same value in the Meta webhook settings. |
| `WHATSAPP_APP_SECRET` | Optional, but recommended in production. When set, every webhook call must carry a valid `X-Hub-Signature-256`. |
| `WHATSAPP_TEMPLATE_*` | Optional names of approved message templates (see §6). |
| `JWT_SECRET` | Long random string used to sign login tokens. Required in production. In development a temporary one is generated, which signs everyone out on restart. |
| `JWT_EXPIRES_IN` | How long a sign-in lasts (default `7d`). |
| `ADMIN_USERNAME` · `ADMIN_EMAIL` · `ADMIN_PASSWORD` | The first admin account. `npx prisma db seed` creates it, and re-running the seed resets its password to `ADMIN_PASSWORD`. |
| `PAYMENT_ENCRYPTION_KEY` | 32 random bytes as 64 hex characters (`openssl rand -hex 32`). Encrypts the payment credentials saved in Admin → Payments. Back it up: if it changes, the keys must be entered again. |
| `UPLOAD_DIR` | Where Admin Panel uploads are stored. Default `uploads`, i.e. `Golf-Backend/uploads` (a relative path is resolved from the backend folder, not from where the API was started). Files are served at `/api/uploads/…`. |
| `TRUST_PROXY` | Set to `true` behind Nginx or Cloudflare. |

---

## 3. REST API (`/api`)

| Method & path | Description |
|---|---|
| `GET /rooms` | Active rooms plus pricing rules (bands, member discounts, club fee, policy). |
| `GET /availability?roomId=room-1&date=YYYY-MM-DD` | Hourly slots from 10:00 to 22:00, each with `status` (`available` / `booked` / `past`) and `maxDuration`. `roomId` accepts a UUID, a slug, or the website id (`bay-1`). |
| `POST /bookings/quote` | Live price. If `phone` belongs to an active member, member pricing is applied. |
| `POST /bookings` | `{ roomId, date, startHour, durationHours, clubRental, phone, name, email? }`. Creates or updates the user by phone, prices the booking, saves it atomically, and sends a WhatsApp ticket. Returns `409` if the slot is taken. |
| `GET /bookings/by-phone?phone=+15551234567` | Upcoming and past bookings, the active membership, and lesson requests. |
| `PATCH /bookings/:bookingCode/cancel` | `{ phone }`. The phone must match the booking. The response says whether it was a late cancellation. A WhatsApp receipt is sent. |
| `POST /memberships/activate` | `{ phone, email, name }`. Creates a 1-year $500 membership and sends a WhatsApp welcome. |
| `GET /memberships/status?phone=` · `PATCH /memberships/cancel` | Check or cancel a membership. |
| `POST /lessons/inquire` | `{ firstName, lastName, email, phone?, packageTitle, packageId?, preferredDate?, preferredTime?, skillLevel?, notes? }`. |
| `PATCH /lessons/:id/cancel` | `{ phone }` or `{ email }`. |
| `GET/POST /webhooks/whatsapp` | Meta webhook (verification and incoming messages). |
| `GET /health` | Database and WhatsApp status. |

**Accounts** (`Authorization: Bearer <accessToken>`):

| Method & path | Description |
|---|---|
| `POST /auth/register` | `{ firstName, lastName?, email, username?, phone?, password }`. Creates a customer account (`role: USER`). If the phone or email already belongs to a guest who booked without an account, that guest record is upgraded, so their past bookings stay linked. |
| `POST /auth/login` | `{ identifier, password }`, where `identifier` is an email or a username. Returns `{ accessToken, user: { id, firstName, lastName, email, username, phone, role } }`. |
| `GET /auth/me` | The signed-in profile and its current `role`. |

**Admin Panel** (JWT required, and the user's role must be `ADMIN`; the role is re-read from the database on every request):

- `GET /admin/overview`: today's bookings and revenue, the next 7 days, active members, new lesson requests, rooms online.
- `GET /admin/bookings`. Optional filters: `search` (guest name, phone or booking code), `date` or `dateFrom`/`dateTo`, `status` (`PENDING`, `CONFIRMED`, `CANCELLED`), `roomId` (UUID), `source` (`WEB`, `WHATSAPP`, `WALK_IN`), `paymentStatus` (`PAID`, `PENDING`, `MANUAL`, `UNPAID`). With `page` (and `pageSize`, up to 100) it returns `{ items, page, pageSize, pages, summary: { total, confirmed, revenue } }`, and `summary` covers every match. Without `page` it returns a plain list (500 rows at most) for today, or for the filters given.
- `POST /admin/bookings` (walk-in or staff booking; the phone is optional, and the hour in progress can still be booked) · `PATCH /admin/bookings/:code/cancel`
- `GET /admin/rooms` · `PATCH /admin/rooms/:id { isActive }`: take a room offline or bring it back.
- `GET /admin/memberships` · `POST /admin/memberships { name, phone, email }` · `PATCH /admin/memberships/:id/cancel`
- `GET /admin/lessons?lessonStatus=` · `PATCH /admin/lessons/:id/status`
- `GET /admin/users?role=&q=` · `POST /admin/users { firstName, lastName, username, email, phone, password, role }` · `PATCH /admin/users/:id/role { role?, password? }`. You can't remove your own admin access, and the last admin can't be demoted.
- `POST /admin/reminders/run`

Passwords are hashed with bcrypt (12 rounds). Login and registration are limited to 10 attempts per minute per IP.

Errors use Nest's standard shape: `{ statusCode, message, error }`.

---

## 3b. Admin Panel CMS (website content & business settings)

Everything a manager edits in the Admin Panel is stored in PostgreSQL. The website reads it from `GET /api/content` on every page load, so saved changes appear on the next refresh, with no redeploy.

**Content sections:** each one is stored as a JSON row in the `SiteContent` table and validated on save.

| Section | What it controls |
|---|---|
| `brand` | Business name, logo wordmark, tagline, booking button label, SEO title and description |
| `hero` | Home hero eyebrow, headline, subheadline, button labels and link, background video or image, highlight pills |
| `about`, `highlights` | Story paragraphs, stats and photo, plus the "Why choose us" cards |
| `games` | Games page copy and the extra-time note |
| `membership` | Plan name, **price**, term, guests per member, **hourly member discounts**, perks and benefits |
| `lessons` | Game Analysis copy, price groups, bookable packages, skill levels and preferred times |
| `contact`, `hours` | **Business phone, email and street address** (defaults: (540) 378-6402 · info@salemgolfzone.com · 200 E 4th St, Salem, VA 24153), map link, WhatsApp booking number, social links, newsletter text, and **opening hours per day** |
| `faq`, `policies` | FAQ items in any order, cancellation policy, club-rental note (`{fee}` is replaced with the fee), extra policies |
| `pricing` | **Club rental fee** and the hours at which the Standard and Peak bands start |

**These settings drive the booking engine, not just the text:**
- **Opening hours** decide which start times can be booked on the web, on WhatsApp and for walk-ins. Closed days can't be booked at all.
- **Band start hours**, **member discounts** and the **club fee** are used by `PricingService` for every quote and booking.
- **Membership price and plan name** apply to new activations.
- **Brand name and policy text** appear in every WhatsApp message, and the **business address, phone and email** are added to the end of each confirmation, cancellation, reminder, lesson and membership message. A customer who sends the bot *Contact* gets the address, phone, email, map link and opening hours.
- **Phone numbers:** saved US numbers are tidied to `(540) 378-6402`, and website links dial `tel:+15403786402`. The data migration `20261207190000_business_contact` and the seed fill the default contact details only where those fields are empty.

**Rooms:** `Room` now has `description`, `imageUrl`, `peakRate` (an optional price per hour from the peak start hour), and `minDurationHours` / `maxDurationHours` (each 1–6). Admins can add rooms, edit them, and enable or disable them. A disabled room disappears from public booking, and its existing bookings are kept.

**Media uploads:** `POST /api/admin/uploads` accepts JPG, PNG, WebP, GIF or AVIF images up to 8 MB, and MP4 or WebM videos up to 60 MB. Files are saved in `UPLOAD_DIR` (default `Golf-Backend/uploads`) and served at **`/api/uploads/…`**, so they work behind any reverse proxy that forwards `/api` (the older `/uploads/…` path still works too). On a VPS, keep this folder when you redeploy and include it in your backups.

**Nginx:** Nginx rejects request bodies over **1 MB** by default, which makes larger photo uploads fail. The Admin Panel shrinks big photos before uploading (to ≤ 2560 px wide), but still raise the limit in your `server { }` block:

```nginx
client_max_body_size 64m;          # photos up to 8 MB, videos up to 60 MB

location /api/ {
    proxy_pass http://127.0.0.1:4000;   # the API keeps the /api prefix
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
}
```

The public site hides slideshow photos whose uploaded file is missing, and the Admin Panel marks them as "File missing" so you can remove them.

**Seeding never overwrites edits:** `npx prisma db seed` only creates rooms and content sections that are missing.

**Booking codes:** new bookings get `SGZ-1001`-style codes. Older bookings keep their `LS-` codes, and the WhatsApp bot accepts both.

**Admin endpoints added in this release** (all require an `ADMIN` JWT):
- `GET /admin/content` · `PUT /admin/content/:key` · `POST /admin/content/:key/reset`
- `GET /admin/rooms` · `POST /admin/rooms` · `PATCH /admin/rooms/:id`
- `POST /admin/uploads`
- `GET /admin/system` (WhatsApp connection status, with no secrets) · `POST /admin/whatsapp/test { phone }`

## 3c. Online payments (bring your own gateway)

The owner enters their own keys in **Admin → Payments**. They are stored in `payment_gateway_settings`, encrypted with AES-256-GCM, and read on every checkout and webhook, so changes apply immediately with no restart.

| Method & path | Description |
|---|---|
| `GET /payments/config` | Public: `{ isEnabled, provider, mode, publishableKey, currency, manualInstructions }`. |
| `GET /payments/status/:ref` · `POST /payments/cancel { ref }` | Return page after paying (`ref` is the booking's UUID). |
| `POST /webhooks/stripe` · `/webhooks/square` · `/webhooks/paypal` | Signature checked against the raw body (PayPal: through its verify-webhook-signature API). Duplicates are ignored. |
| `GET` / `PUT /admin/payment-settings` · `PATCH /admin/payment-settings/enabled` · `POST /admin/payment-settings/test` | ADMIN only. Secrets come back as flags and masked previews. |

| Provider | Fields in Admin → Payments | Webhook events |
|---|---|---|
| Stripe | Publishable key, secret key, webhook signing secret | `checkout.session.completed`, `payment_intent.succeeded`, `payment_intent.payment_failed` |
| Square | Access token, location ID, webhook signature key | `payment.created`, `payment.updated` |
| PayPal | Client ID, client secret, webhook ID | `CHECKOUT.ORDER.APPROVED`, `PAYMENT.CAPTURE.COMPLETED`, `PAYMENT.CAPTURE.DENIED` |

One provider is active at a time. Each lives in `src/payments/gateways/`; the booking flow in `checkout.service.ts` is shared. Webhook addresses come from `PAYMENT_WEBHOOK_BASE_URL` (default `https://salemgolfzone.com/api/webhooks`). Square signs the exact address, so it must match.

**Flow with an online provider on:** `POST /bookings` prices the booking from the database, stores it as `PENDING` (the slot is held for 35 minutes) and returns `checkoutUrl`. It becomes `CONFIRMED` + `PAID` through the webhook, the return page, or the 5-minute clean-up job, whichever comes first. Unpaid holds are released.

- WhatsApp bookings and walk-ins are not charged online; they are still confirmed and paid at the venue.
- PayPal payments are captured by the server only while the booking still holds its slot, so an expired or cancelled checkout is never charged.
- Refunds are made in the provider's dashboard. Cancelling a paid booking marks it "Paid: check refund" in Admin → Bookings.
- A payment that arrives after its slot was released and taken is marked the same way and logged as `REFUND DUE`.
- Every create, update, enable, disable and test is written to `audit_logs` with field names only.

## 4. WhatsApp booking assistant

When a guest sends **Hi**, **Menu** or **Book** (the website's "Book via WhatsApp" button pre-fills "Book"), they get three buttons:

- **Book a Room**
  1. Pick a room from a list.
  2. Pick from the next 7 days. Fully booked days are hidden.
  3. Pick a start time. Only open hours are listed, read live from PostgreSQL, with paging when there are more than 10.
  4. Pick 1, 2 or 3 hours. Only lengths whose consecutive hours are all free are offered.
  5. Choose **Bring Own ($0)** or **Rent Clubs (+$10)**.
  6. Enter a name (first booking only). A one-tap button offers the guest's WhatsApp profile name.
  7. Review an itemised summary, including the automatic member discount, then tap **Confirm Booking** or **Cancel**.
  8. Receive a ticket with the booking ID, room, date, time, total and the 3-hour cancellation policy.
- **My Bookings**: lists upcoming bookings. **Cancel Booking** opens a list to choose from, then a confirmation that warns if the cancellation is late.
- **Membership Info**: shows prices and perks, or the guest's own membership status and expiry.

Typing *cancel* or *reset* clears the conversation. A conversation left idle for 30 minutes expires. Meta's retried deliveries are de-duplicated, and each guest's messages are handled strictly in order.

---

## 5. Connecting Meta WhatsApp Cloud API

1. At developers.facebook.com, create an app of type **Business** and add the **WhatsApp** product.
2. Under **WhatsApp → API Setup**, copy the *Phone number ID* into `WHATSAPP_PHONE_NUMBER_ID`. Copy the temporary token into `WHATSAPP_ACCESS_TOKEN`. For production, create a System User token in Business Settings. While testing, add your own phone as a test recipient.
3. Expose your local API to the internet:
   ```bash
   # option A
   ngrok http 4000
   # option B (no account needed)
   cloudflared tunnel --url http://localhost:4000
   ```
4. Go to **WhatsApp → Configuration → Webhook → Edit**:
   - **Callback URL:** `https://<your-tunnel>/api/webhooks/whatsapp`
   - **Verify token:** the value of `WHATSAPP_VERIFY_TOKEN`

   Click **Verify and save**, then **subscribe to the `messages` field**.
5. Optionally, put your App Secret (App settings → Basic) into `WHATSAPP_APP_SECRET`, then restart the API.
6. Send "Hi" to your business number from WhatsApp.

On a VPS, the callback URL is simply `https://api.yourdomain.com/api/webhooks/whatsapp`.

---

## 6. Message templates (business-initiated messages)

WhatsApp allows free-form messages only within **24 hours of the guest's last message**. That covers bot bookings and anyone who has chatted recently. A guest who books on the **website** without ever messaging you can only receive **approved templates**.

Create these templates (category *Utility*) in WhatsApp Manager, then put their names in `.env`. The API uses a template whenever one is configured, and falls back to plain text otherwise.

| `.env` key | Body parameters |
|---|---|
| `WHATSAPP_TEMPLATE_BOOKING_CONFIRMED` | `{{1}}` name · `{{2}}` booking ID · `{{3}}` room · `{{4}}` date · `{{5}}` time · `{{6}}` total |
| `WHATSAPP_TEMPLATE_BOOKING_CANCELLED` | `{{1}}` name · `{{2}}` booking ID · `{{3}}` room · `{{4}}` date · `{{5}}` time |
| `WHATSAPP_TEMPLATE_BOOKING_REMINDER` | `{{1}}` name · `{{2}}` room · `{{3}}` time · `{{4}}` booking ID |
| `WHATSAPP_TEMPLATE_MEMBERSHIP_ACTIVATED` | `{{1}}` name · `{{2}}` plan · `{{3}}` expiry date |
| `WHATSAPP_TEMPLATE_LESSON_RECEIVED` | `{{1}}` name · `{{2}}` package |

Example body for *booking_confirmed*:

> Hi {{1}}, your Salem Golf Zone booking {{2}} is confirmed: {{3}}, {{4}} at {{5}}. Total {{6}}. We reserve the right to charge for 1 hour if the reservation is not canceled 3 hours prior to starting time.

---

## 7. Production on a VPS (PM2)

```bash
# API
cd Golf/Golf-Backend
npm ci
npx prisma migrate deploy
npx prisma db seed
npm run build

# Website (parent folder)
cd ..
npm ci
npm run build          # needs NEXT_PUBLIC_API_URL set at build time

# Both processes
cd Golf-Backend
pm2 start ecosystem.config.js
pm2 save
pm2 startup
```

Put Nginx (or Caddy) in front of both apps with HTTPS. Route `salemgolfzone.com` to `:3000` and `api.salemgolfzone.com` to `:4000`, and set `TRUST_PROXY=true`.

Run the API as a **single instance**. The reminder job is safe across instances, but the bot's per-guest message ordering is held in memory.

---

## 8. Project layout

```
prisma/              schema.prisma · migrations/ · seed.ts
src/
  common/            business constants, time-zone and phone helpers
  config/            typed env access
  pricing/           PricingService (+ unit tests)
  rooms/             GET /rooms
  bookings/          availability, quote, create (atomic), by-phone, cancel
  memberships/       activate / status / cancel / auto-expire
  lessons/           inquiries
  whatsapp/          Graph API client, notifications, webhook, bot, reminders cron
  auth/              register / login / me, JWT + AdminAuthGuard
  content/           CMS defaults, validation schema, SettingsService, GET /content
  admin/             Admin Panel API (overview, bookings, walk-ins, rooms, CMS, uploads, memberships, lessons, users, WhatsApp)
  health/            GET /health
```
