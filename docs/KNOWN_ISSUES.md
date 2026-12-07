# Phase 0 issue register

Baseline findings. See PROGRESS and CHANGELOG for subsequent corrections. All findings were established by source inspection except A11 (registry), A18 (production build) and the bundle measurement in A15.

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
