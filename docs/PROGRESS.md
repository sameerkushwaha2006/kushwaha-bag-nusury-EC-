# Resume development

Branch `development/nursery-platform` starts at f48557660f76851f6edfafe0744e75d01e37aff4. Phase 0 is a historical baseline. Use the latest change log and tests for current behavior.

| Phase | Status | Delivered or next work |
|---|---|---|
| 0 | VERIFIED | Read-only baseline within the recorded limits. |
| 1 | IMPLEMENTED | AGENTS.md and project documentation established. See BUSINESS_REQUIREMENTS, ROADMAP, DECISIONS, PHASE_0_AUDIT_REPORT and KNOWN_ISSUES. |
| 2 | VERIFIED | Local application hardening and checkout verification. Provider and rollout requirements remain tracked separately. |
| 3 | VERIFIED | Core storefront and existing employee screens verified locally. Owner and assigned-work screens follow later modules. |
| 4 | VERIFIED | Owner and employee lifecycle tested locally. Google linking and signup verified with provider mocks. Live Google setup pending. |
| 5 | VERIFIED | Catalogue roles, categories, variants, SKU, CSV and XLSX import, and duplication passed local verification. Cross-module fields follow their owning phases. |
| 6 | VERIFIED | Core role workspaces, assignments, fulfillment and Owner coupon controls verified. Later operating modules remain in their owning phases. |
| 7 | VERIFIED | Customer commerce, delivery, pickup, receipts and return requests verified locally. Settlement is tracked in Phases 13 and 14. |
| 8 | VERIFIED | Shared ledger, POS, closing, returns, measured sales and batch allocation verified locally. Service billing follows service modules. |
| 9 | VERIFIED | Merchandise coupons, limits, scoped redemption, POS offers and usage export verified. Service offers follow the booking module. |
| 10 | NOT STARTED | Service booking and conflict-safe scheduling |
| 11 | NOT STARTED | Plant Doctor and consultations |
| 12 | NOT STARTED | Garden projects and quotations |
| 13 | NOT STARTED | Gateway sandbox, reconciliation and refunds |
| 14 | NOT STARTED | Supplier, accounting and cost snapshots |
| 15 | NOT STARTED | AI support, retrieval, tickets, escalation |
| 16 | NOT STARTED | Plant intelligence and review |
| 17 | NOT STARTED | Forecast evaluation and insufficient-data handling |
| 18 | NOT STARTED | End-to-end, accessibility and load verification |
| 19 | NOT STARTED | AWS preparation and recovery rehearsal |

## Latest Phase 2 checkpoint

Completed work spans backend auth middleware, registration/recovery, employee controller, models, server initialization, mail error handling and the operator script. Order, product, coupon and analytics controllers now use the new checkout/lifecycle services and archive/detail paths. Frontend auth context and customer checkout/profile/detail, staff product and order pages changed. Exact file lists are available in the development commits. Compatible package updates are locked.

Real local MongoDB 8 replica-set test suite passed 5/5, zero skipped. Tests exercise invalid OTP challenges, registration, resend, verification, login, wrong role, logout revocation, email change, staff permission denial, internal product lookup/archive, invalid stock, invalid quantities, coupon math, competing sales, idempotent retry, ownership, concurrent cancellation and rollback. Email was mocked. Backend syntax checks and frontend production build passed; 112 modules and JS 458.26 kB (119.72 kB gzip). No browser E2E run. Compatible audit fixes leave backend 6 advisory entries (3 high, 3 moderate) and frontend 4 (2 high, 2 moderate). npm audit remains a failing gate.

See DATABASE_SCHEMA for additive fields, index and deployment preflight. Test databases were isolated and ephemeral. The earlier onboarding container was found stopped. nursery-qa-rs runs independently and passed replica-set primary and transaction checks.

Previous checkpoint: Replace the legacy Cloudinary upload adapter with a patched SDK and byte-signature validation, and cover JPEG/PNG/WebP and invalid content using provider mocks (A09/A11). Continue input/output allowlists and sanitized error handling/CORS. Address remaining dependency advisories with tested major upgrades. Verify session behavior across block/reactivation and failed logout. Complete non-default price, admin coupon bounds, financial reporting, cancellation policy, booking and ledger tests in the respective phases. No production rollout until historical data, security, permissions and end-to-end workflows are verified.

External verification pending for Brevo and Cloudinary. Later phases need development Google OAuth configuration, payment sandbox and optional AI provider; AWS, domain and production credentials are relevant only for explicitly approved production work. No paid resource required to continue the next task.

Challenge send/verification budgets are now persisted per account in MongoDB in addition to the IP limit. Twelve concurrent calls against a budget of three admitted exactly three. The TTL index handles eventual cleanup and the update itself enforces window expiry.

Email collision preflight and staged unique partial index verified locally. Production requires reviewed reconciliation. Latest backend run: 6/6 tests passed.

## Latest dependency and upload verification

A09 and A11: replaced the legacy upload storage adapter. Multer limits request size/count, Sharp decodes approved formats, strips metadata and bounds pixels/dimensions, and Cloudinary receives normalized WebP. Partial provider failures and failed writes trigger cleanup of newly uploaded assets. Historical URL-only assets still need an ownership/backfill strategy before deleting them. Live provider delivery remains unverified. Upgraded Cloudinary, Sharp, Multer, cron, Vite and React Router. Removed the unused SMTP dependency and overrode Express's pinned qs version. Both npm audits now report zero known advisories, superseding earlier counts.

Backend suite 8/8 passed, zero skipped. Production build passed (100 modules, 478.72 kB JS / 124.25 kB gzip). Twelve headless Chromium route checks passed on 390px and 1280px viewports: home, shop, cart and the customer/staff/manager protected-route redirects, with fixture catalogue responses. This does not cover checkout browser E2E or manual accessibility. Configurable CORS origins, simple query parsing and sanitized API errors were added.

Previous checkpoint: verify remaining Phase 2 authorization/input edges (employee deactivation/reactivation, customer blocking and logout failure, sensitive projections and product/coupon financial bounds). Add API and browser checkout coverage with seeded local data before starting Phase 3. Feature and rollout gaps remain as listed in the phase table.


## Phase 2 closeout

Blocking customers and deactivating staff invalidate existing tokens after reinstatement. Staff status requires a boolean. Customer response and manager customer projections omit private account fields, and order serialization removes checkout internals. The UI reports unconfirmed remote logout while clearing local credentials. Product writes validate paise precision and discount ordering. Coupon administration validates values and dates and preserves server-owned redemption counts.

Eight backend tests passed with expanded MongoDB HTTP assertions. Headless Chromium verified customer login, product add-to-cart, COD checkout, confirmation navigation and persisted order history on a 390px viewport against a seeded isolated replica set. Brevo and Cloudinary remain live-unverified. Per-session identity, delegated staff privileges and operational accounting are planned in later phases.

Next implementation unit: Phase 3 storefront hero and catalogue states.


## Phase 3 storefront checkpoint

Home uses the approved palette, live category counts and optional real catalogue photography. Unverified claims and synthetic store metrics were removed. Shop search and sort links, responsive filters, request cancellation and retry are supported. Product cards separate navigation and purchases and expose named controls. Product details have retry, navigation breadcrumbs and document titles. Mobile checkout input labels are associated with controls. Sign-in shows invalid credential errors and resumes the guarded checkout journey.

Production build and diff checks passed. Headless Chromium verified homepage and shop flows at 390px and 1280px, including category loading, product navigation and actions, search and catalogue retry. Seeded mobile checkout passed after both a failed sign-in and a successful return to checkout. Email was mocked and no live provider was used.

Next: apply the storefront design to cart and customer account views, verify keyboard navigation and review small-screen overflow in employee pages. Dashboard features dependent on Owner and employee assignment models remain in their scheduled phases.

### Cart and account accessibility checkpoint

Cart quantity and removal actions now have item-specific accessible names. Profile fields have associated labels and password autocomplete hints. Profile updates announce status. Chromium verified keyboard movement from the home search input to its submit control and verified mobile account field labels after signing in. Build and whitespace checks passed. Next unit is small-screen employee navigation and layout, followed by the Phase 3 regression sweep and Phase 4 role and account provisioning.

### Employee mobile checkpoint

Manager and Staff now share a responsive layout with separate desktop collapse and mobile menu state. The mobile menu closes on navigation or Escape, returns focus appropriately and keeps closed links out of the tab order. Desktop compact controls retain accessible names.

Production build and six Chromium checks passed at 320px, 390px and 1280px using employee API fixtures. Phase 3 core UI is verified locally. Owner-specific and assigned-work screens follow the role and task modules. Phase 4 starts with Owner provisioning and employee invitations.

## Phase 4 Owner and employee checkpoint

Implemented offline Owner provisioning, password plus TOTP sign-in, OTP replay prevention, role-scoped Owner sessions, and Owner-controlled Manager and Staff invitations, password setup, reset, deactivation and permission grants. Existing Manager accounts retain prior operational permissions until reviewed. New employees begin with no delegated permissions. Manager staff mutations are restricted once the Owner account exists. The Owner workspace supports invitation and permission changes, with a separate activation page using a private one-time link.

Build passed. MongoDB-backed suite passed 10/10, including the TOTP vector, replay rejection, Manager/Owner separation, concurrent activation, reset and session invalidation, and Manager report permission enforcement. No live mail, production migration or Owner provisioning performed. Next: customer Google OIDC and safe account linking, then Phase 4 regression and catalogue design.

### Phase 4 Google sign-in checkpoint

Customers can sign in with email or phone plus password. Optional Google sign-in verifies provider identity and a one-time nonce. New Google customers complete the phone step. Existing customers link explicitly in their profile with their current password and matching verified email. Google credentials never grant employee access.

The full MongoDB suite passed 11/11, the production build passed and the backend production dependency audit reported zero known advisories. Chromium verified the Google signup UI using a mocked Google script and API. Live Google verification requires the configured web client. Rollout also requires the staged normalized-email index preflight described in DATABASE_SCHEMA.

Next: Phase 5 catalogue category hierarchy and product assignment, while keeping legacy category keys stable.

## Phase 5 category checkpoint

Owner and authorized Managers can create top-level categories and subcategories, rename, reorder and hide them. Public navigation, category filters and the existing product editor now use the same taxonomy. New product assignments require active categories, and legacy products and order snapshots retain their category keys. Disabling a category affects navigation and assignment. Archive individual products to stop sales. No example inventory was added.

Build passed. The MongoDB suite passed 11/11 with category scope, hierarchy, parent filtering, visibility and legacy-override assertions. Next: owner/manager product editing, SKU and variants, confidential costs, stock units, draft and publish controls and bulk import. Later phases remain pending.

### Phase 5 product administration checkpoint

Owner and delegated Managers can browse and maintain products through the same catalogue editor. Manager catalogue, pricing and stock changes have separate backend permission checks. New products in the Owner and Manager editor start unpublished. SKU is normalized and uniquely indexed when present. Botanical name is editable, and purchase cost is selected only in pricing-authorized administration. Existing Staff routes retain their delegated permissions.

MongoDB checks passed for Owner product creation, SKU uniqueness, Manager pricing and stock denial, and cost visibility. Full suite 11/11 and production build passed. Next: atomic bulk catalogue import, then variant SKU and stock-unit design before checkout integration.

### Phase 5 CSV import checkpoint

The Owner catalogue and pricing-authorized Manager catalogue support bounded CSV upload, validated category slugs and prices, required unique SKUs and transactional draft creation. MongoDB confirmed duplicate-SKU rollback and public invisibility of imported drafts. The full suite passed 11/11. The production build and backend dependency audit passed. Mobile Chromium verified file selection, request submission and confirmation using API fixtures. Excel import remains pending.

Next: implement separately stocked product variants and the customer variant picker using the existing product ID in cart and inventory transactions. Follow with stock units, Excel import and the Phase 5 verification sweep before Phase 6. Phases 6–19 remain open.

### Phase 5 product variants checkpoint

Owner and authorized Managers can add separately priced and stocked variants with a unique SKU and label. Product details offer a variant selector. Cart and order snapshots preserve the chosen variant and unit. The inventory transaction uses the existing product ID and only deducts from the selected SKU. Existing products default to piece units. Pot, pack and bag use whole counts.

MongoDB suite passed 11/11 with variant discovery, nested-variant rejection, isolated stock deduction and order snapshot assertions. Production build passed. Mobile Chromium verified the variant picker and cart row with API fixtures. Next: finish Phase 5 by adding Excel import using the same validation and transaction, then run the catalogue regression sweep. Weight-based inventory quantities remain in Phase 8 with the POS and stock-ledger consistency design. Phases 6–19 remain pending.

### Phase 5 closeout

The catalogue editor now supports XLSX alongside CSV and can duplicate a product as a new draft. The importer bounds both incoming and expanded workbook size and rejects formula cells. Duplicates keep catalogue descriptions, pricing and photographs, while stock and sales start at zero and SKU is left empty. Added colour, material, weight description, season and maintenance fields.

The MongoDB suite passed 11/11 including multipart XLSX import, malformed workbook rejection and draft duplication. Production frontend build and production dependency audit passed. The catalogue module is locally verified. The AI-assisted draft workflow, supplier relationship, tax settings, and delivery eligibility are tracked with their later owning modules. Next is Phase 6 staff assignments and the Owner operations overview.

## Phase 6 staff assignments checkpoint

Owner and Managers with the Assignments permission can assign daily work and resolve stock-condition reports. Staff land on a mobile-first English/Hindi workspace that lists assigned and overdue work, with start/completion actions and damage reporting. Optional photos are re-encoded and stored privately. Only the assigned worker and authorized supervisors can fetch them. Status transitions write actor and time history. The Owner overview shows current orders, recognized online revenue and low-stock counts from live database queries. Bookings and other specialist workspaces will connect through their owning modules.

All 12 backend tests and the production build passed. The new database test covers role and cross-worker denial, completion order, private photo retrieval and report resolution. Headless mobile Chromium verified start, language switch and completion with API fixtures. Next: add authorized Owner and Manager order and coupon operations, then customer pickup, delivery rules and invoice work.

### Phase 6 core operations closeout

The Owner can manage orders and coupons alongside employees, catalogue and assignments. Managers with Orders access can progress fulfillment through the same lifecycle as the Owner. Product archival is a separate Manager permission. Database regression coverage verified unauthorized Manager order updates and archive attempts, Owner order transitions and Owner-only coupon administration. All 12 backend tests and the frontend build passed.

Phase 6 core workspaces are locally verified. POS, services, quotations, accounting, support, provider refunds and AI panels will be attached when their workflows exist. Phase 7 starts with pickup, local delivery settings and address selection.

## Phase 7 commerce checkpoint

Owner-configured local delivery pincodes, fees, free-delivery threshold and optional store pickup now drive checkout. Products can require pickup. The server rejects incompatible fulfillment and snapshots the pickup address or delivery address. Pickup has a ready-for-collection state and confirms collection before recognizing cash. Customers can save and reuse delivery addresses, track orders, print summaries and paid receipts, and submit one return or refund request per received order. Approval, money movement and statutory tax invoices remain in the payment and accounting phases.

The MongoDB suite passed 12/12, including postcode filtering, pickup-only rollback, custom paise fees, pickup state transitions, and return-request ownership and retries. Mobile Chromium verified pickup checkout, confirmation and print mode with API fixtures. Production build passed, with employee workspaces split into separate chunks. Brevo templates were connected but live sending remains unverified.

Next: Phase 8 stock movement journal, POS checkout and reconciliation.

## Phase 8 POS and inventory checkpoint

Online checkout, cancellations, walk-in sales and stock adjustments share the Product stock balance and append movement records in the same MongoDB transaction. Owner and delegated Managers can receive stock, record damage or losses, post returns to stock and reconcile counts with a stale-balance guard. Older stock has no fabricated history. POS supports cash, offline UPI references, optional pricing-authorized discounts, printable receipts and India-local daily POS closing. Replayed payments and duplicate UPI references do not deduct stock again.

The full backend suite passed 13/13 and the production build passed. MongoDB verified a last-unit online/POS race, duplicate reference rollback, stale stock adjustment rejection, closing differences and stock preservation after closing. Mobile Chromium verified the walk-in sale, receipt and closing controls with API fixtures. Offline UPI is a recorded tender, not gateway verification.

Phase 8 remains in progress. Next: weighted sales with gram-based balance units, batches and expiry, and POS return handling. Combined product/service invoicing and provider refunds depend on their owning modules. Phases 9–19 remain open.

### Phase 8 weighted sales and counter returns

Loose-stock SKUs use integer grams and selling prices per kilogram. POS converts the line value into paise with deterministic rounding. Whole-unit products preserve their existing stock and price behavior. Loose SKUs are POS-only for this release. Manager POS returns require a separate permission. The recorded full refund uses the original tender and can restore stock when the operator confirms the items are saleable. Returns reduce the open day's tender total and cannot restore stock twice.

The local test MongoDB container hit its open-file limit when suites overlapped. Restarted the isolated container, confirmed the replica-set primary and ran the suite serially. All 13 tests and the frontend build passed, including weighted checkout, online denial for loose SKU, and idempotent POS refunds and stock restoration. Next: batch inventory, expiry-aware sale allocation and reconciliation before Phase 9. Later phases remain open.

### Phase 8 batch tracking closeout

An Owner or delegated catalogue Manager can enable batch tracking when creating a zero-balance SKU. Stock receipt and adjustment record a lot code, optional expiry and observed lot balance. Sales allocate unexpired lots by earliest expiry in the stock transaction. Online cancellations and restocked POS returns reverse the original allocations. The public catalogue and POS use saleable balance. The inventory ledger shows physical and expired stock separately.

A fresh isolated MongoDB replica set was initialized on the test port after the previous container again exhausted file descriptors. The fresh test instance limits idle WiredTiger file handles. All 13 serial backend tests passed, including batch allocation, expired-stock denial, lot restoration and shared checkout. Production build passed. Mobile Chromium verified batch entry and expiry display with API fixtures.

Phase 8 is locally verified for product POS, returns, stock ledgers, batch/expiry and daily reconciliation. Combined service billing will attach when paid service bookings are available. Next: Phase 9 coupon scope and Owner-delegated discount limits.

## Phase 9 delegated discounts checkpoint

The Owner can grant Manager coupon access and set independent percentage and rupee caps. Managers can manage only their own issued coupons and must keep percentage coupon caps within the Owner's monetary limit. Coupon redemption and preview recheck the issuing Manager's active status and current limits. Disabling a coupon keeps its history. The old staff coupon administration path is limited to legacy installations before Owner provisioning.

The serial MongoDB suite passed 13/13, including limits, ownership isolation, authorized preview and denial after a limit reduction. The production build passed. Next: product/category eligibility, first-order and customer limits, free delivery, POS redemption and coupon usage reporting.

### Phase 9 merchandise coupon closeout

Product/category eligibility now uses server-priced items. Product and category selections form a union, and top-level categories include active children. Checkout enforces first-order and per-customer limits in its transaction, and free-delivery coupons deduct the actual fulfillment fee. POS accepts merchandise coupons for walk-ins, with the same issuer rules and global usage counter. Customer-specific or shipping coupons require an eligible customer checkout. Manual discounts and coupons do not stack at POS. Coupon usage is exportable from the authorized dashboard.

The serial MongoDB suite passed 13/13. After final currency-rounding and coupon-code validation changes, the six focused checkout, POS and Owner tests passed. Mobile Chromium verified category selection and usage CSV export using API fixtures. Production build passed. Phase 9 merchandise offers are locally verified. Service-specific offers depend on the service catalogue and payment stages.

Next implementation unit: Phase 10 service catalogue and booking requests, followed by appointment conflict handling and task assignment. Phases 10–19 remain open.

## Phase 10 Mali booking and scheduling

Customers can request an Owner-configured gardening service, enter the service address and preferred India time, attach an optional private photo, accept a specific quote revision, view the invoice and leave feedback. The Owner sets each service's expected duration, travel buffer and advance percentage. The Manager needs explicit booking permission to see requests and customer details. The Owner or delegated Manager checks availability, issues a quote, records offline payments, assigns a Mali and verifies completion before the invoice is issued. The Mali uses the existing task workflow and can attach completion evidence. Online payments and provider refunds are deferred to Phase 13.

Visit assignments and nursery tasks serialize writes for the same staff member and date using MongoDB transactions. Both sides of a visit get the configured travel buffer. Existing nursery tasks without clock times conservatively reserve the whole day. The new collections and indexes are additive and require the same replica-set support as checkout. No backfill is required. Configure gardening services and grant booking access before opening the workflow to customers.

Verification covered invalid quote revisions, private image access and WebP normalization, advance requirements, duplicate payment denial, ownership and Manager scopes, conflicting concurrent appointments, maintenance conflicts, completion, invoice issuance and feedback. The serial MongoDB suite passed 14/14 and the frontend production build passed. Next: Phase 11 Plant Doctor consultation, preliminary guidance and qualified review.

## Phase 11 Plant Doctor and paid consultation

The Plant Doctor counter now supports Owner-configured phone, video and home consultation modes. Customers submit symptoms, plant history and a private photo, review the itemized consultation, treatment and material charges, and request follow-ups from completed cases. Staff with Owner-confirmed qualifications can review their own cases and sign findings only after finishing the assigned appointment. A Manager needs an explicit Plant Doctor permission, and cannot grant expert access or sign the findings. Completion and invoice issuance require a signed report. Scheduling shares the Mali calendar, including travel and nursery coverage.

Free preliminary advice uses local symptom rules and displays its uncertainty. Video appointments use an external meeting coordinated by the nursery through quote notes. Model-backed photo identification and online payment are tracked in Phases 16 and 13 respectively. No provider was called, and the additive service, staff and task fields need no backfill. The Owner must confirm expert qualifications and configure consultation modes before use.

The full serial MongoDB suite passed 14/14. The booking integration exercises consultation scope isolation, symptom advice, fee breakdown, payment, private photo access, qualification and revocation, signed report gating and follow-up ownership. The frontend production build passed. Next: Phase 12 garden development and quotations.

## Phase 12 Garden development and quotations

Customers can request a garden project with site details, preferences, budget, timeline and private photographs. The Owner or explicitly authorized Manager coordinates the site consultation, records its fee and findings, issues an itemized quotation, collects the advance, schedules materials and assigned labour, and publishes progress. The customer approves a specific quotation revision. Staff use their existing task workflow. Final invoicing requires full payment and completed assignments.

Project work reserves the assigned staff member's day against gardening, consultation and nursery work. Project costs track materials, labour and transport separately, with cash receipts and margin visible to authorized operators. The additive project collection and task reference require no backfill. Consultation and project payments are recorded offline pending Phase 13. No stock is moved by a material schedule.

All 15 serial MongoDB tests and the frontend production build passed. The project test covers photo privacy, quote approval scope, concurrent advance collection, two-way maintenance conflicts, project task visibility, duplicate cost submission, final payment, completion gating and invoice totals. Next: Phase 13 payment provider comparison, sandbox checkout, reconciliation and refunds.

## Phase 13 payment sandbox and reconciliation

Razorpay test-mode checkout uses server-calculated INR amounts for merchandise, appointment advances and balances, and garden consultation, advance and balance payments. Online merchandise fulfillment waits for verified capture. Cash on receipt and the existing local delivery and pickup flows remain available. Operators can record cash or offline UPI for service and project charges. Hosted Checkout handles payment details.

The raw request body is verified before parsing webhook JSON. Captures are matched to the canonical provider order, amount, business record and quote version. MongoDB transactions record each valid charge once. Stale captures are surfaced for reconciliation. The Owner can query the test provider, request full refunds for cancelled merchandise, requested merchandise returns or unapplied captures, and see their confirmed status. Applied service refunds require manual reconciliation. Test mode is disabled by default and requires `RAZORPAY_SANDBOX_ENABLED`, `RAZORPAY_TEST_KEY_ID`, `RAZORPAY_TEST_KEY_SECRET` and `RAZORPAY_WEBHOOK_SECRET`. No production payment key is accepted. There is no schema backfill.

All 16 serial MongoDB tests and the frontend production build passed. Payment fixtures cover disabled configuration, inventory reservation and replay, ownership, capture signatures, amount mismatch, duplicate events, fulfillment gating, stale revisions, cancellation and refund confirmation. Provider calls in the tests are mocked. Merchant sandbox credentials were unavailable for a live test, and hosted browser checkout and actual payment methods remain unverified. No provider was provisioned or charged. Next: Phase 14 suppliers, purchases and accounting.

## Phase 14 suppliers and accounting

The Owner and explicitly delegated Manager can maintain suppliers, record purchase invoices and partial payments, view outstanding balances and record operating expenses. Supplier invoices preserve subtotal, supplier GST, payment references and the outstanding amount in integer paise. Concurrent payments cannot exceed the balance. The Owner can maintain business identity and GST registration details.

The cash-basis report groups by Indian calendar day, month or year and exports CSV. It separates online and counter merchandise, gardening, Plant Doctor, garden projects, supplier payments and expenses. Refunds are attributed to their own dates. Discounts are shown separately and already reflected in net receipts. Sandbox transactions are visible separately and excluded from operating totals. Project cost estimates are tracked in Phase 12 and do not automatically post duplicate cash expenses. Existing merchandise and service receipts remain available. GST filing and historical inventory cost valuation are outside this ledger. New collections and indexes are additive.

All 17 serial MongoDB tests and the frontend build passed. Accounting checks cover Owner-only GST settings, Manager scope, supplier invoice duplication, concurrent overpayment denial, retry-safe partial payments, refunds, discounts, sandbox exclusion and CSV. Next: Phase 15 grounded support and human escalation.

## Phase 15 grounded support and escalation

Support answers retrieve current delivery settings, active service records, public product prices and app-backed FAQs. Responses cite their source. The local retrieval and response templates use no model service or outbound tool. Questions outside supported topics and requests for a person create customer-scoped tickets with a short request summary. The Owner or explicitly delegated Manager can reply and resolve; customers can view replies and read markers. The assistant has no order, pricing or refund mutation tools.

Ticket and reply email notifications use the existing Brevo transport when `SUPPORT_EMAIL_ENABLED=true` and a Brevo key is available. `SUPPORT_RECIPIENT` can override the Owner recipient. Customer notices require a verified email address. Emails contain the ticket reference and omit the private conversation. Notification failures preserve the ticket and can be retried from the Owner dashboard. No live messages were sent during development.

All 18 serial MongoDB tests and the frontend build passed. The support test covers grounded answers, exclusion of internal costs and archived products, refusal to act on private records, role boundaries, request replay, account isolation, replies, notification recipients, read status and resolution. Additive ticket collection, no backfill. Next: Phase 16 plant identification and care recommendations.

## Phase 16 plant photo matching and recommendations

The Plant Guide compares a customer photo against the nursery's Owner-verified reference library. The Owner assigns light, space and maintenance preferences to a published plant with a botanical name and verifies its reference photo. The system retains small reference descriptors rather than storing the uploads. Customer images are processed locally and discarded. Ambiguous, low-detail and distant comparisons return no result. Matches are visual candidates and never confirm species or disease. Optional symptom checks are preliminary and can lead to a Plant Doctor consultation.

Recommendations filter the same reference library for suitable conditions and in-stock public products. Publishing requires real nursery reference photos. Model accuracy against a representative set of plant photos remains unmeasured, and this implementation is limited to the nursery reference set. No external model or paid service is used. The reference collection is additive.

All 19 serial MongoDB tests and the frontend build passed. The plant guide test covers upload validation, Owner-only reference management, ambiguous matches, preliminary guidance, withholding internal costs, matching growing conditions, archived references and changed identities. Next: Phase 17 demand forecasting and business analytics.

## Phase 17 demand forecasting and analytics

Owner and reports-enabled Manager views compare online delivery and counter sales by complete India calendar week. Sandbox orders, cancelled orders and refunded transactions are excluded from demand. Current saleable inventory uses the same expiry rules as checkout. The dashboard compares two simple recent-sales baselines on the last four complete weeks and estimates restock quantities for the selected lead time.

Restock quantities are withheld when there are fewer than 12 comparable weeks, fewer than six weeks with sales, no recent sales, or backtest error above 50 percent. The estimate uses recorded sales and does not infer unmet demand during stockouts. Annual seasonality is unverified. One additive delivery-date index supports the report. No backfill or live forecast claim.

Both targeted forecast tests passed against the isolated replica set, including access controls, sales exclusions, IST week boundaries and batch stock. The frontend production build passed with a 500 kB entry-chunk warning. Next: Phase 18 end-to-end regression and hardening.

## Phase 18 regression, security and optimization

The API now bounds catalogue and order pagination and JSON request size, treats order search as literal text, sets response security headers, and prevents caching of authenticated and account-path responses. Catalogue uploads retain their multipart limits. Trusted reverse proxy hops are configurable and default to direct client addressing. The frontend defers several Owner and receipt screens. The entry chunk is 491.28 kB minified and 130.58 kB gzip, down from the Phase 17 500.17 kB entry chunk.

All 23 serial backend tests passed. The production build passed without the entry-chunk warning. Backend and frontend production dependency audits reported zero advisories. Mobile Chromium against an isolated replica set verified customer sign-in, the Mali request form, support escalation, protected Manager navigation and Owner booking, accounting, forecast and payment pages. No deployed or production data was used. Next: Phase 19 AWS deployment preparation and deferred production handoff.

## Phase 19 AWS preparation and handoff

Prepared the AWS architecture and deployment, monitoring, backup, recovery and cost controls in `docs/DEPLOYMENT.md`. Added a digest-pinned non-root production Dockerfile, environment examples, startup validation, liveness and MongoDB readiness endpoints, and graceful termination. Container dependencies install through a trusted optional build-time CA without changing runtime certificate validation.

The fresh serial suite passed 25/25 and the frontend production build passed. A local production-mode process booted against the isolated replica set, returned successful health and readiness, and shut down cleanly on SIGTERM. The Docker image built successfully after recovering local disk space and supplying the workspace registry CA. Its generated local image and cache were removed to preserve capacity. Container runtime on AWS and an AWS restore drill remain unverified.

Phases 10–18 have development checkpoints. Phase 19 implementation covers local release preparation. Production provisioning, domain or DNS changes, live-provider validation, real plant reference accuracy and production traffic cutover remain deferred. No changes were made to `main`.

## Premium responsive UI refresh

Applied the approved light storefront direction across shared customer and employee UI. The homepage uses two optimized generated editorial photos, a responsive hero, catalogue category links and a gardening service section. The light palette extends through public and account screens and the Owner, Manager and Staff workspaces. Updated account navigation, product cards, controls and narrow cart layouts.

The frontend production build and Git whitespace check passed. Chromium layout smoke checks passed on 18 routes at 320, 390, 768 and 1440 pixels with isolated API fixtures. Checks included hero image decoding and adding a fixture product to the cart. Live payment, mail and OAuth flows were outside this visual verification. No database migration is required. Review the development Preview on real devices after Vercel builds this checkpoint.

## Storefront footer and navigation polish

Rebuilt the shared footer with compact shop, garden service and account navigation, a nursery location, and a separate employee login row. Delivery pricing stays with storefront and checkout settings, avoiding a hardcoded threshold in the footer. Added accessible search labels and reset scroll on forward storefront navigation.

Frontend production build and Git whitespace check passed. Chromium verified footer rendering, category navigation, scroll position, and desktop and mobile search at 320, 390, 768 and 1440 pixels using isolated responses. No migration. Review the refreshed footer in the development Preview.

## Form contrast and booking layout

Removed the legacy dark fallback from shared booking fields. Native text inputs, dropdowns and options, dates, text areas and file inputs now use the common light form palette. Added a responsive panel and short instructions to the customer visit and consultation forms. Existing form data, validation and submission routes are preserved.

Frontend production build and Git whitespace check passed. Chromium checked controls and page overflow on 14 customer and employee routes at 320, 390, 768 and 1440 pixels using isolated API fixtures. Booking checks included keyboard dropdown selection, filling contact and address fields and local file selection. No live requests or database migrations were needed. Verify the development Preview after Vercel builds this checkpoint.

## Storefront and workspace section polish

Applied the storefront design to page headings, catalogue and product panels, cart and account screens, login and recovery steps, booking services and printable order summaries. The homepage now links to all three gardening services. Updated the shared Owner, Manager and Staff workspaces with clearer navigation and page headings, responsive tables and Owner overview metrics. Existing permissions and submission flows are preserved.

Frontend production build and Git whitespace check passed. Ran Chromium layout smoke checks against all 73 declared content routes at 390 and 1440 pixels with isolated API responses. Five routes needed more complete fixtures and passed targeted reruns. These checks covered page rendering and horizontal overflow, with fallback states for unavailable orders. Authenticated live workflows and populated production records were outside this pass. No migration. Review the development Preview.

## Nursery contact and visit information

Added the owner-provided public nursery name, contact number, address and plus code, opening hours, and owner name to a bilingual homepage section. The homepage shows the supplied slogans, plant and supply categories, and garden setup service. The footer shares the same contact information. Directions use the supplied plus code and city in Google Maps. The existing hero artwork is illustrative pending a real nursery photo.

Frontend build and Git whitespace checks passed. Chromium verified the visit anchor, bilingual content, phone URI, encoded Maps destination and no horizontal overflow at 320, 390, 768 and 1440 pixels. No call was placed. No migration. Next: add the nursery's own entrance and garden photos when available.

## Google sign-in for existing customer accounts

The customer login page now shows the active session and opens Google settings directly or lets customers switch accounts. If Google identifies an existing unlinked email, password sign-in now opens the profile's Google linking panel. The existing backend checks still require a signed-in customer, verified matching email, and the current password.

Frontend build and Git whitespace checks passed. Isolated Chromium fixtures verified the existing session screen, switch account, password handoff after the Google conflict, linking, and subsequent Google sign-in. Live Google consent and account linking require the customer's own account. No migration or backend deployment needed.

## Render trial release security patch

Updated Mongoose and its MongoDB driver to remove the current critical npm
advisories. Converted save hooks to promise-based middleware and explicitly
enabled the existing aggregation update pipelines under Mongoose 9.
No application data migration is required.

All 25 serial backend tests passed on an isolated MongoDB 8 replica set.
The Node.js 24 production-mode startup passed both health and readiness
probes. Both production dependency audits report zero known npm
vulnerabilities. The frontend production build passed with the Render trial
API origin. Live Render deployment and provider checks remain unverified.
