# Baseline API contracts

Prefixes from backend/server.js are /api/customer/auth, /api/manager, /api/staff/auth, /api/products, /api/orders, /api/reviews and /api/coupons. In reviewsCoupons.js r1 serves reviews and r2 serves coupons. Routes below describe the baseline.

## customerAuth.js

```js
router.post('/register', c.register);
router.post('/verify-reg-otp', c.verifyRegOtp);
router.post('/login', c.login);
router.post('/forgot-password', c.forgotPassword);
router.post('/verify-otp', c.verifyOtp);
router.post('/reset-password', c.resetPassword);
router.get('/me', customerProtect, c.getMe);
router.put('/profile', customerProtect, c.updateProfile);
router.put('/password', customerProtect, c.changePassword);
router.post('/address', customerProtect, c.addAddress);
router.post('/wishlist/:productId', customerProtect, c.toggleWishlist);
```

## manager.js

```js
router.post('/setup', auth.setupManager);
router.post('/login', auth.managerLogin);
router.get('/me', managerProtect, auth.getManagerProfile);
router.get('/staff', managerProtect, auth.getAllStaff);
router.post('/staff', managerProtect, auth.addStaff);
router.put('/staff/:staffId', managerProtect, auth.updateStaff);
router.delete('/staff/:staffId', managerProtect, auth.deleteStaff);
router.get('/dashboard', managerProtect, analytics.getDashboard);
router.get('/revenue', managerProtect, analytics.getRevenueChart);
router.get('/top-products', managerProtect, analytics.getTopProducts);
router.get('/category-sales', managerProtect, analytics.getCategorySales);
router.get('/stock-analysis', managerProtect, analytics.getStockAnalysis);
router.get('/customers', managerProtect, analytics.getCustomers);
router.get('/customers/:id', managerProtect, analytics.getCustomerDetail);
router.put('/customers/:id/block', managerProtect, analytics.blockCustomer);
router.put('/customers/:id/unblock', managerProtect, analytics.unblockCustomer);
router.post('/customers/:id/penalty', managerProtect, analytics.issuePenalty);
router.get('/notifications', managerProtect, analytics.getNotifications);
router.put('/notifications/:id/read', managerProtect, analytics.markNotifRead);
```

## orders.js

```js
router.post('/', customerProtect, c.placeOrder);
router.get('/my', customerProtect, c.getMyOrders);
router.get('/all', staffProtect, c.getAllOrders);
router.get('/manager/all', managerProtect, c.getAllOrders);
router.get('/:id', customerProtect, c.getOrderById);
router.put('/:id/cancel', customerProtect, c.cancelOrder);
router.put('/:id/status', staffProtect, c.updateOrderStatus);
```

## products.js

```js
router.get('/', c.getProducts);
router.get('/categories', c.getCategories);
router.get('/staff/all', staffProtect, c.staffGetProducts);
router.get('/:id', c.getProduct);
router.post('/', staffProtect, checkPermission('manageProducts'), upload.array('images', 5), c.createProduct);
router.put('/:id', staffProtect, checkPermission('manageProducts'), upload.array('images', 5), c.updateProduct);
router.delete('/:id', staffProtect, checkPermission('manageProducts'), c.deleteProduct);
router.patch('/:id/stock', staffProtect, checkPermission('manageStock'), c.updateStock);
```

## reviewsCoupons.js

```js
r1.get('/:productId', rc.getReviews);
r1.post('/:productId', customerProtect, rc.addReview);
r2.post('/validate', customerProtect, rc.validateCoupon);
r2.get('/', staffProtect, checkPermission('manageCoupons'), rc.getCoupons);
r2.post('/', staffProtect, checkPermission('manageCoupons'), rc.createCoupon);
r2.put('/:id', staffProtect, checkPermission('manageCoupons'), rc.updateCoupon);
r2.delete('/:id', staffProtect, checkPermission('manageCoupons'), rc.deleteCoupon);
```

## staffAuth.js

```js
router.post('/login', staffLogin);
router.post('/forgot-password', staffForgotPassword);
router.post('/verify-otp', staffVerifyOtp);
router.post('/reset-password', staffResetPassword);
router.get('/me', staffProtect, getStaffProfile);
```

### Phase 2 changes to the baseline

* Removed public manager setup. Use the trusted operator script in README for initial legacy Manager provisioning.
* Customer, manager and staff authentication prefixes each expose protected POST /logout. Successful logout revokes all current tokens for that account.
* PUT /api/customer/auth/profile requires the current password to change email. A 202 response requests a code from the new address. Submit emailOtp with the same email and password to finish. Pending codes expire after ten minutes.
* GET /api/products/staff/:id requires manageProducts. DELETE /api/products/:id archives the record. Stock changes also require manageStock.
* Staff order listing and status writes require manageOrders. Status changes follow the fulfillment sequence. Set collected=true when confirming COD payment on delivery.
* POST /api/orders accepts Idempotency-Key. Reusing a key and identical request returns the prior order. Reusing the key for another payload returns 409. The storefront supplies keys. Legacy clients omitting keys retain prior retry semantics.
* A cancellation restores stock transactionally once. Coupon uses count accepted orders even if subsequently cancelled, pending Owner policy on reinstatement.

### Owner and employee provisioning

Owner routes below use `/api/owner`. Login requires email, password and the current authenticator `code`. The role uses an expiring Owner bearer token.

| Method | Path | Purpose |
|---|---|---|
| POST | /login | Verify credentials and authenticator code. |
| GET | /me | Read current Owner identity. |
| POST | /logout | Revoke issued Owner sessions. |
| GET | /employees | Read Manager and Staff roster and permissions. |
| POST | /employees | Create pending Manager or Staff with denied operational permissions. Return one-time activation token. |
| PATCH | /employees/:role/:id | Set active status or permissions. Send the complete Manager permission set. |
| POST | /employees/:role/:id/invitation | Deactivate and replace password activation link. |

`POST /api/employees/activate` consumes a valid invitation for the assigned role and sets the employee's chosen password. Send `token` and `password`. There is no employee role selection on activation.

### Phase 5 category endpoints

Public `GET /api/categories` lists active categories. `GET /api/products/categories` includes display name and parent for populated categories. A parent category filter includes its active children. Owners manage metadata under `/api/categories`, and Managers with `catalogue` permission use `/api/manager/categories`. On either prefix, use `GET /manage` for active and inactive categories, `POST /` to create and `PATCH /:slug` to rename, reorder or change visibility.

Owner and pricing-authorized Managers can `POST /import` under their respective catalogue prefixes (`/api/owner/catalogue` and `/api/manager/catalogue`). Send JSON with a `csv` string containing 1–200 records, at most 512 KB. Required headers are `sku,name,category,price`. Optional headers are `discountPrice,botanicalName,description`. Category values are active slugs. The transaction creates drafts with zero stock and fails as a unit on a validation error or duplicate SKU.

Catalogue import accepts the previous JSON CSV contract or a multipart `file` containing CSV or XLSX. XLSX uses its first sheet and the same headers. Cells must contain plain values. Formulae, macro payloads and oversized workbooks are rejected. `POST /:id/duplicate` on the Owner or Manager catalogue creates a standalone unpublished copy with zero stock and no SKU or inherited variant relation.

### Phase 6 work assignments

Owner and delegated Managers use `/api/owner/tasks` and `/api/manager/tasks`. List by `day` in India local date format, list `/assignees`, create tasks, resolve reports or cancel assignments at `/:id/status`, and read authenticated evidence at `/:id/photo`. Staff use `/api/staff/tasks` for their own today and overdue list, progress updates and `/stock-issues` reports. Completion and reporting accept optional multipart `photo`. Task photo payloads are private and are absent from list responses.

### Phase 7 fulfillment, receipts and returns

`GET /api/delivery` returns current fulfillment settings. `PUT /api/delivery` requires the Owner role. Checkout accepts `fulfillment` as `delivery` or `pickup`. Older clients default to delivery. The checkout transaction reads the configured fees and pincodes and enforces pickup-only products. Pickup status progresses through `ready_for_pickup` and then `delivered` on collection. Customers retrieve their order summary or paid receipt through the existing ownership-scoped order endpoint and can submit a reason at `POST /api/orders/:id/return-request` for delivered orders. This records a request for review.

### Phase 8 inventory and POS

Owner and delegated Managers use `/api/owner/inventory` or `/api/manager/inventory` to search stock, list a product's movements and post a received, damaged, dead, count-adjusted or returned movement. Include the observed current count in `expectedStock`. The POS endpoints under `/api/owner/pos` and `/api/manager/pos` support product lookup, recent sales, an idempotent sale with cash or offline UPI tender, and daily closing at `/closing`. Pricing permission is required to discount. Closing compares the counted POS cash to the recorded cash total and blocks further sales for that local date.

POS catalogue entries with stock unit `g` price by kilogram and accept integer gram quantities. They are excluded from online checkout. POS sales snapshot line totals in paise. `POST /:id/return` records a full refund already given at the counter using the original tender. Send `note`, `restock` and, for offline UPI, an independent `reference`. The operation reduces the local day's net cash or UPI and restores stock only when requested. Managers require POS and POS returns permissions.

### Phase 9 merchandise offers

Coupon administration accepts products (IDs), categories (slugs), firstOrderOnly, perCustomerLimit and validFrom. Owner-issued offers can set discountType to free_delivery. Customer quote requests may send items and fulfillment for a server-priced discount preview. The checkout transaction rechecks eligibility, Manager delegation and limits. POS accepts an optional couponCode in place of a manual discount. The usage counter reflects committed orders or POS sales, including orders subsequently cancelled.
