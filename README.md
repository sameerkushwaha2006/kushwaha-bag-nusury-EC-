# 🌿 Kushwaha Baag Nursury
**MERN Stack E-Commerce Platform** | Aalampatti, Ghazipur, Uttar Pradesh

---

## Tech Stack
- **Backend**: Node.js, Express.js, MongoDB, Mongoose
- **Frontend**: React.js (Vite), React Router
- **Auth**: JWT (3 separate tokens)
- **Images**: Multer + Cloudinary
- **Scheduler**: node-cron (stock alerts)

---

## 3 User Roles

| Role | Login URL | Kaam |
|------|-----------|------|
| Customer | /login | Plants kharidna, orders track karna |
| Staff | /staff/login | Products add karna, orders handle karna |
| Manager | /manager/login | Analytics dekhna, staff manage karna |

---

## Setup

### Backend
```bash
cd backend
cp .env.example .env
# .env mein apni values bharo
npm install
npm run dev
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

### First manager account

Manager setup returns 404 by default. For a fresh instance, set
`MANAGER_SETUP_SECRET` to a random value of at least 32 characters. Over a
private connection or HTTPS, send a POST request to `/api/manager/setup` with
the value in the `X-Manager-Setup-Secret` header and the manager's name, email,
and password in the JSON body. Remove the bootstrap secret after setup.

## Environment Variables (.env)
```
PORT=5000
MONGODB_URI=mongodb+srv://...
JWT_SECRET=<strong-random-secret>
CLOUDINARY_CLOUD_NAME=...
CLOUDINARY_API_KEY=...
CLOUDINARY_API_SECRET=...
```

---

## Key Features
- ✅ Role-based JWT Authentication (Customer/Staff/Manager)
- ✅ Manager creates Staff with custom permissions
- ✅ Product management with Cloudinary image upload
- ✅ COD order system with 7-stage tracking
- ✅ Coupon/discount system
- ✅ Stock alert system (cron job - every 30 min)
- ✅ Revenue analytics dashboard
- ✅ Customer block/penalty system
- ✅ Wishlist & Reviews
- ✅ Search, filter, pagination

---

## API Endpoints Summary
| Base | Description |
|------|-------------|
| `/api/customer/auth` | Customer register/login |
| `/api/manager` | Manager login, staff mgmt, analytics |
| `/api/staff/auth` | Staff login |
| `/api/products` | Products CRUD |
| `/api/orders` | Order management |
| `/api/reviews` | Product reviews |
| `/api/coupons` | Coupon management |

## Plant recommendations

The product detail page shows up to four in-stock alternatives. Recommendations
use shared catalog tags and category, with ratings as a tie-breaker. They work
locally without a hosted model, API key, or customer data.

## Container staging

Build with `docker build -t kushwaha-baag .`. Run the image on port 5000 with
`MONGODB_URI` and `JWT_SECRET` injected at runtime, using a staging database
and a strong staging signing secret. Supply the Cloudinary and Brevo settings
for staging uploads and email. The container serves the storefront and API
on the same origin, and `GET /healthz` returns 200 once MongoDB is connected.

For AWS staging on a budget, first confirm that the account's Free Tier plan
or credits cover the selected EC2 instance, storage, and networking. The same
container can run on a single eligible EC2 instance behind an HTTPS reverse
proxy. Keep port 5000 private, use `/healthz` for readiness, and keep secrets
outside the image. Restrict database access to the application, and bootstrap
the first manager from a private staging network before allowing public
traffic. Validate storefront navigation, catalog, and checkout in staging.

## Checkout and testing

Checkout currently supports cash on delivery. Razorpay is the selected
provider for online checkout. Verify the integration with Razorpay Test Mode
credentials and a staging webhook endpoint before enabling online payments.

Run `TEST_MONGODB_URI=mongodb://127.0.0.1:27017 npm --prefix backend test`
against a development MongoDB server. The integration test creates and
removes its own temporary database.

### AI care guide

Set `OPENAI_API_KEY` on the backend to show the **AI care guide** button in the
product's Care Tips tab. The default model is `gpt-4.1-mini`. Set
`OPENAI_PLANT_CARE_MODEL` to use another Responses API model. The feature
requires a customer login, sends only the product name, category, and existing
care notes, and allows 20 generation attempts per server process per hour.
Use a dedicated API project with a usage budget. Catalog care tips remain
available when the assistant is disabled or unavailable.

## Nursery operations

- **Stock history:** Staff with stock permission can record supplier receipts,
  losses, and corrections against a batch reference from the product list.
  Each entry and the product quantity update are written together. The history
  screen shows active batch balances and the latest 100 adjustments. Each sale
  uses untracked stock first, then the oldest received batches. Staff can see
  the assigned batches on each order, and cancellation restores those batches.
  Stock already on hand before batch tracking stays untracked. Use Stock history
  and the actual batch reference to record losses in tracked stock.
- **Delivery:** Set `DELIVERY_PINCODES` to a comma-separated list of serviceable
  PIN codes, `DELIVERY_PINCODE_FEES` to optional overrides such as
  `233001:60,221001:75`, and `DELIVERY_SLOTS` to comma-separated delivery
  preferences such as `Morning,Evening`. The default charge is ₹50 below
  ₹500 and free from ₹500. With no PIN allowlist, valid Indian PIN codes are
  accepted. A preferred slot does not reserve capacity.
- **Returns:** Customers can request a return for a delivered order. Managers
  can approve or reject the request and record a completed refund reference.
  Recording a reference does not transfer funds.
- **Restock alerts:** With `BREVO_API_KEY` configured, customers with verified
  emails can subscribe on sold-out product pages. The stock job checks for
  restocked products every 30 minutes and sends one notification per subscription.
- **Identify a plant:** Signed-in customers can submit a JPEG or PNG up to
  2 MB. The image is passed to the configured OpenAI model for likely matches.
  This uses the same API key and request budget as the AI care guide.
- **Language:** The Hindi/English selection is saved in the browser and applies
  to key navigation, shop, cart, and checkout labels. Other copy and catalog data
  continue to display as authored.

### Dated delivery bookings

Set `DELIVERY_SLOT_CAPACITY` to a value from 1 to 100 alongside `DELIVERY_SLOTS`
to enable capacity-limited bookings. Customers can choose one of the next 14
dates in India Standard Time. MongoDB's unique delivery-seat index prevents
two orders from booking the last seat. Cancelled orders release the seat.
When the setting is unset, configured slots remain preferences.

### Printable plant care tags

From **Staff → Products**, open **QR care tag** for an active plant. Download
the QR image or print the label. Scanning it opens the public plant care page
without requiring a customer account. Set the frontend build variable
`VITE_PUBLIC_STOREFRONT_URL` to the permanent storefront origin before printing
labels for distribution. With Docker, pass it as a build argument.

### Supplier purchase orders

Staff with stock permission can open **Purchase orders** from a product or a
stock alert. Record a supplier, quantity, and unit cost. On delivery, select
**Receive full order** and enter the supplier's batch reference. The receipt
updates the available quantity and links a stock history entry to the order in
the same operation. An open order can also be cancelled without changing stock.
Purchase orders are internal records for one product each.


## Security configuration

For a same-origin frontend and API, enable `AUTH_COOKIE_SESSIONS=true`.
The staging container enables it. With `NODE_ENV=production`, browser session
cookies require HTTPS. Switching an existing environment to cookie mode
requires users to sign in again. Existing split-origin deployments can retain
bearer sessions while moving the API behind the storefront origin. Set the
backend's `CORS_ORIGINS` to the comma-separated frontend origins and the
frontend build variable `VITE_API_URL` to the backend API base, including
the `/api` path.

Set `TRUST_PROXY_HOPS` only when the service is reachable through exactly
that number of trusted reverse proxy hops and direct access is blocked.
Login, setup and OTP routes use MongoDB-backed limits. Old plaintext OTPs
stop working after the update. Request a fresh code.

The storefront privacy page describes current collection and third-party
processing. Before public launch, verify HTTPS, MongoDB transport and storage
encryption, restricted backup access, and confirm the nursery's retention
policy for publication.

### Order reliability and email delivery

Use replica-set or sharded MongoDB for production. On supported topology,
checkout commits inventory, coupon use, delivery booking, the order and its
confirmation email task together. Local standalone MongoDB uses guarded stock
updates and compensates for failed reservations. The checkout API accepts
an optional `Idempotency-Key` UUID to replay an unchanged request safely.

With `BREVO_API_KEY` configured, the backend checks queued order emails every
15 seconds. Jobs survive server restarts and back off after temporary failures.
Confirmation and delivery jobs have up to five processing attempts. A retry
can occasionally repeat an email if the provider accepted it just before the
worker lost its connection.
