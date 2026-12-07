# Phase 0 repository audit

The audit inspected sameerkushwaha2006/kushwaha-bag-nusury-EC- at f48557660f76851f6edfafe0744e75d01e37aff4 on work. Initial and final trees were clean. The follow-up remote check confirmed main matched. The published nursery cloud environment ran the audit. README.md was the only project guide.
 
## Architecture and inventories

React 18.3.1, Router 6.30.3, Axios 1.13.6, Vite 5.4.21. Express 4.22.1, Mongoose 8.23.0, bcryptjs 2.4.3, JWT 9.0.3, Multer 1.4.5-lts.2, Cloudinary 1.41.3 and Brevo HTTP. See API_DOCUMENTATION and DATABASE_SCHEMA for the route and field inventories. Customer, staff and manager logins use role-specific JWTs; customer tokens last seven days by default and employee tokens one day. Customers can read their own orders. Manager administers staff and customer records and sees reports. Staff have product/stock/coupon flags, but the order flag was unenforced. No Owner role.

Storefront includes listings, product detail, cart, checkout, order history, profile and wishlist. Staff pages cover dashboard, inventory, products, orders and coupons. Manager pages cover staff, customers, analytics, stock, orders and notifications. Wrong routes break confirmation and profile password changes. Fixed category enum, no variants, no stock ledger. COD uses database prices and configured code defaults. Online payments, POS, service booking, consultations, quotations, accounting, human escalation, AI, localization and PWA were missing. Product photos, reviews, wishlist, positive auth and live checkout were implemented but unverified. Manager revenue includes unpaid or cancelled orders.

## Verification

Production build passed with duplicate display warning, 103 modules, JS 433.31 kB (111.16 kB gzip), CSS 17.87 kB. npm ls passed in both packages. Backend syntax checks passed. Node 24.22.3, npm 11.19.1, Python 3.12.14 and pip 26.2.2. No tracked test or lint suite. npm audit reported backend 3 critical, 9 high, 8 moderate; frontend 11 high, 6 moderate, 3 low. Ten isolated HTTP checks passed: root/products/categories 200, protected order read/write and manager dashboard 401, wrong role 403, invalid customer token 401, empty customer registration/login 400. Catalogue queries used fixtures. Local 127.0.0.1:27017 refused connection and mongod was absent from PATH. Onboarding had succeeded earlier; the cause of the difference was unverified at audit time. Cloudinary, Brevo, deployed services, production data, real mobile/keyboard UX and database-backed flows were unverified.

## Evidence and priorities

A01 Critical | Public privileged bootstrap | managerAuthController.js:10–18 | Count then create is publicly callable on an empty database. Provision the initial privileged identity out of band.
A02 Critical | Stock deduction and invalid quantities | orderController.js:11–63, Order.js:7–14,50–54 | Per-line reads precede separate stock, order, coupon and counter writes. Count-based numbers collide. Combine lines, validate units, use transactional conditional stock writes and idempotency.
A03 High | Customer route mismatches | CartCheckoutPages.jsx:202, App.jsx, CustomerPages.jsx:271, routes/customerAuth.js:15 | Confirmation URL lacks order ID and profile uses the wrong password endpoint. Align routes and cover both workflows.
A04 High | OTP retry and mail failure | customerAuthController.js:20–35, emailService.js:180–203 | Pending registration prevents retry and OTP mail failures are swallowed. Bound resends and propagate failure.
A05 High | Cancellation and status changes diverge | orderController.js:101–117,137–149 | Staff cancellation skips restoration. Customer cancellation is split across writes. Delivery marks payment paid. Use transactional transitions and explicit COD collection.
A06 High | Staff authorization and stock validation | routes/orders.js:9–13, routes/products.js:10–17, productController.js:93–125 | Order permission unused, product writes accept stock, dedicated stock updates skip validators. Enforce action-specific permissions and field policies.
A07 High | Account response and update scope | customerAuthController.js:94–103, analyticsController.js:109–142, managerAuthController.js:72–95,117 | Password-only projections can expose OTP and PII. Email changes skip verification. Staff mutations lack creator scope. Project operational fields and scope updates.
A08 High | Challenge and session lifecycle | customerAuthController.js, managerAuthController.js, middleware/auth.js, AuthContexts.jsx, services/api.js | Plain OTPs, Math.random, absent limits, and bearer tokens surviving logout/reset. Hash challenges, strictly validate and rate limit requests, add revocation.
A09 Medium | Upload validation and environment loading | config/cloudinary.js:1–21, server.js:5–9, productController.js:93–96 | Format and size restrictions exist. Verify content, load config before imports and manage replaced assets.
A10 High | Coupon preview and redemption differ | reviewCouponController.js:35–71, orderController.js:28–46, Others.js:16–28 | Start time ignored, rounding/caps differ and redemption precedes order commit. Centralize bounded paise arithmetic and transactional redemption.
A11 High | Dependency advisories | both package-lock.json files | Registry returned 20 affected package entries per stack. Backend included three critical entries. Triage runtime reachability, patch supported versions and retest.
A12 High | Unsettled sales counted as revenue | analyticsController.js:17–22,53,75, orderController.js:60–62,101–117 | Cancellation leaves spend/loyalty inflated. Separate placed, collected, refunded and net amounts. Historical cost unavailable.
A13 Medium | Product hard deletion | productController.js:109–112, Order.js:7–14, Customer.js:29, Others.js:5 | Reviews, wishlists and stock restoration retain references. Archive products and preserve snapshots.
A14 Medium | Error disclosure and hardcoded CORS | server.js:13–22,35–39 and controller catches | Raw errors reach clients. Configure exact origins per environment, sanitize responses and redact logs.
A15 Medium | Unbounded queries and eager bundles | analyticsController.js:87,105–110, productController.js:25–27,60, orderController.js:124–131, stockChecker.js:6, HomePage.jsx:25–27, App.jsx | Bound pagination and search, index candidate queries, reduce full scans and split employee code.
A16 Medium | Paginated product editor | StaffProducts.jsx:152, productController.js:57 | Edit looks in first page only. Fetch internal detail by ID including inactive products.
A17 Medium | Review aggregate consistency | reviewCouponController.js:6–20,26–29 | Product existence unchecked, insert and rating write separate. Validate references, paginate and maintain consistent totals.
A18 Low | Duplicate display style | ProductDetailPage.jsx:111 | Build confirms inline-flex overrides flex. Retain one value and verify layout.
A19 Medium | Release verification gaps | package scripts, server.js:9–10,41–51, config/db.js | No suites or CI. Startup independent of DB readiness and jobs run per process. Gate readiness, add tests and coordinate stock jobs.

## Original tracked tree

```text
.gitignore
README.md
backend/config/cloudinary.js
backend/config/db.js
backend/controllers/analyticsController.js
backend/controllers/customerAuthController.js
backend/controllers/managerAuthController.js
backend/controllers/orderController.js
backend/controllers/productController.js
backend/controllers/reviewCouponController.js
backend/middleware/auth.js
backend/models/Customer.js
backend/models/Manager.js
backend/models/Order.js
backend/models/Others.js
backend/models/Product.js
backend/models/Staff.js
backend/package-lock.json
backend/package.json
backend/routes/customerAuth.js
backend/routes/manager.js
backend/routes/orders.js
backend/routes/products.js
backend/routes/reviewsCoupons.js
backend/routes/staffAuth.js
backend/server.js
backend/utils/emailService.js
backend/utils/stockChecker.js
frontend/index.html
frontend/package-lock.json
frontend/package.json
frontend/src/App.jsx
frontend/src/components/common/Footer.jsx
frontend/src/components/common/Navbar.css
frontend/src/components/common/Navbar.jsx
frontend/src/components/product/ProductCard.jsx
frontend/src/context/AuthContexts.jsx
frontend/src/context/CartContext.jsx
frontend/src/main.jsx
frontend/src/pages/customer/AuthPages.jsx
frontend/src/pages/customer/CartCheckoutPages.jsx
frontend/src/pages/customer/CustomerPages.jsx
frontend/src/pages/customer/HomePage.jsx
frontend/src/pages/customer/ProductDetailPage.jsx
frontend/src/pages/customer/ShopPage.jsx
frontend/src/pages/manager/ManagerLayout.jsx
frontend/src/pages/manager/ManagerPages1.jsx
frontend/src/pages/manager/ManagerPages2.jsx
frontend/src/pages/staff/StaffLayout.jsx
frontend/src/pages/staff/StaffPages.jsx
frontend/src/pages/staff/StaffProducts.jsx
frontend/src/services/api.js
frontend/src/styles/global.css
frontend/vercel.json
frontend/vite.config.js
```

P0 security and transactional checkout. P1 accounts, catalogue, inventory and POS. P2 scheduling and accounting. P3 AI and ML after clean data. P4 PWA and infrastructure optimization. Preserve historic IDs, verify email uniqueness, migrate variants additively and test restore before migration.
