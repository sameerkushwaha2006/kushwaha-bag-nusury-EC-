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

### Initial Manager provisioning

From a trusted terminal in `backend/`, set MONGODB_URI, MANAGER_EMAIL and MANAGER_NAME. Read the initial password without echo and pass it on stdin.

```bash
read -rs -p 'Initial password: ' initial_password
printf '%s' "$initial_password" | node scripts/provisionManager.js
unset initial_password
```

Existing managers continue to use the employee login. Later employee creation follows the Owner migration plan.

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
