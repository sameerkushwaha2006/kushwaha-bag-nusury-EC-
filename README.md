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

### Pehla Manager Account Banana
```bash
POST http://localhost:5000/api/manager/setup
Body: { "name": "...", "email": "...", "password": "..." }
# Sirf ek baar kaam karega
```

---

## Environment Variables (.env)
```
PORT=5000
MONGODB_URI=mongodb+srv://...
JWT_SECRET=koi_bhi_secret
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
