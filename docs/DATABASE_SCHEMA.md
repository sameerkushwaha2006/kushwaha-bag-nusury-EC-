# Baseline MongoDB schema definitions

## Customer.js

```js


const customerSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  phone: { type: String, required: true, unique: true, trim: true },
  email: { type: String, sparse: true, lowercase: true, trim: true },
  isEmailVerified: { type: Boolean, default: false },
  regOtp: { type: String },
  regOtpExpiry: { type: Date },
  password: { type: String, required: true, minlength: 6 },
  role: { type: String, default: 'customer' },
  avatar: { type: String, default: '' },

  isBlocked: { type: Boolean, default: false },
  blockReason: { type: String, default: '' },
  blockedAt: { type: Date },

  addresses: [{
    label: { type: String, default: 'Home' },
    street: String,
    city: String,
    state: { type: String, default: 'Uttar Pradesh' },
    pincode: String,
    landmark: String,
    isDefault: { type: Boolean, default: false }
  }],

  wishlist: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Product' }],

  penalties: [{
    amount: Number,
    reason: String,
    status: { type: String, enum: ['pending', 'paid'], default: 'pending' },
    issuedAt: { type: Date, default: Date.now },
    paidAt: Date
  }],

  resetOtp: { type: String },
  resetOtpExpiry: { type: Date },

  totalOrders: { type: Number, default: 0 },
  totalSpent: { type: Number, default: 0 },
  loyaltyPoints: { type: Number, default: 0 },
  lastLogin: { type: Date },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

```

## Manager.js

```js


const managerSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true },
  phone: { type: String, default: '' },
  role: { type: String, default: 'manager' },
  isActive: { type: Boolean, default: true },
  lastLogin: { type: Date }
}, { timestamps: true });

```

## Order.js

```js
const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
  orderNumber: { type: String, unique: true },
  customer: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true },

  items: [{
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
    name: String,
    image: String,
    price: Number,
    quantity: Number,
    category: String
  }],

  phone: { type: String, required: true },
  deliveryAddress: {
    name: String, street: String, city: String,
    state: String, pincode: String, landmark: String
  },

  subtotal: { type: Number, required: true },
  deliveryCharge: { type: Number, default: 50 },
  discount: { type: Number, default: 0 },
  couponCode: { type: String, default: '' },
  totalAmount: { type: Number, required: true },

  paymentMethod: { type: String, default: 'cod' },
  paymentStatus: { type: String, enum: ['pending', 'paid', 'failed'], default: 'pending' },

  orderStatus: {
    type: String,
    enum: ['placed', 'confirmed', 'packing', 'shipped', 'out_for_delivery', 'delivered', 'cancelled'],
    default: 'placed'
  },

  statusHistory: [{
    status: String,
    note: String,
    updatedBy: String,
    timestamp: { type: Date, default: Date.now }
  }],

  notes: { type: String, default: '' },
  cancelReason: { type: String, default: '' },
  deliveredAt: Date,
  cancelledAt: Date
}, { timestamps: true });

```

## Others.js

```js
const mongoose = require('mongoose');

// ---- REVIEW ----
const reviewSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  customer: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true },
  rating: { type: Number, required: true, min: 1, max: 5 },
  comment: { type: String, default: '' },
  isVerifiedPurchase: { type: Boolean, default: false }
}, { timestamps: true });

reviewSchema.index({ product: 1, customer: 1 }, { unique: true });
const Review = mongoose.model('Review', reviewSchema);

// ---- COUPON ----
const couponSchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true, uppercase: true },
  discountType: { type: String, enum: ['percentage', 'fixed'], required: true },
  discountValue: { type: Number, required: true },
  minOrderAmount: { type: Number, default: 0 },
  maxDiscount: { type: Number },
  usageLimit: { type: Number, default: 100 },
  usedCount: { type: Number, default: 0 },
  validFrom: { type: Date, default: Date.now },
  validUntil: { type: Date },
  isActive: { type: Boolean, default: true },
  description: { type: String, default: '' }
}, { timestamps: true });

const Coupon = mongoose.model('Coupon', couponSchema);

// ---- NOTIFICATION ----
const notificationSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['low_stock', 'out_of_stock', 'new_order', 'new_customer', 'penalty_issued']
  },
  title: String,
  message: String,
  data: mongoose.Schema.Types.Mixed,
  isRead: { type: Boolean, default: false },
  priority: { type: String, enum: ['low', 'medium', 'high'], default: 'medium' }
}, { timestamps: true });

const Notification = mongoose.model('Notification', notificationSchema);

module.exports = { Review, Coupon, Notification };
```

## Product.js

```js
const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  nameHindi: { type: String, trim: true, default: '' },
  category: {
    type: String, required: true,
    enum: ['indoor', 'outdoor', 'medicinal', 'seasonal', 'flowering', 'fruit', 'vegetable', 'succulents', 'bonsai', 'herb']
  },
  description: { type: String, default: '' },
  price: { type: Number, required: true, min: 0 },
  discountPrice: { type: Number, default: 0 },
  images: [{ type: String }],

  stock: { type: Number, required: true, default: 0, min: 0 },
  stockThreshold: { type: Number, default: 10 },
  sold: { type: Number, default: 0 },

  ratings: { type: Number, default: 0 },
  numReviews: { type: Number, default: 0 },

  careTips: {
    sunlight: { type: String, default: '' },
    water: { type: String, default: '' },
    soil: { type: String, default: '' },
    fertilizer: { type: String, default: '' },
    temperature: { type: String, default: '' }
  },

  specifications: {
    height: { type: String, default: '' },
    potSize: { type: String, default: '' },
    difficulty: { type: String, enum: ['Easy', 'Medium', 'Hard'], default: 'Easy' }
  },

  tags: [String],
  badge: { type: String, enum: ['new', 'bestseller', 'offer', 'limited', 'trending', ''], default: '' },
  isFeatured: { type: Boolean, default: false },
  isActive: { type: Boolean, default: true },

  lowStockNotified: { type: Boolean, default: false },
  outOfStockNotified: { type: Boolean, default: false }
}, { timestamps: true });

productSchema.index({ name: 'text', nameHindi: 'text', tags: 'text', description: 'text' });

module.exports = mongoose.model('Product', productSchema);
```

## Staff.js

```js


const staffSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  resetOtp: { type: String },
  resetOtpExpiry: { type: Date },
  password: { type: String, required: true },
  phone: { type: String, default: '' },
  role: { type: String, default: 'staff' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Manager' },

  permissions: {
    manageProducts: { type: Boolean, default: true },
    manageOrders: { type: Boolean, default: true },
    manageStock: { type: Boolean, default: true },
    manageCoupons: { type: Boolean, default: false }
  },

  isActive: { type: Boolean, default: true },
  lastLogin: { type: Date }
}, { timestamps: true });

```

Preserve ObjectIds and embedded order snapshots. Before adding uniqueness, preflight existing email and SKU collisions. Introduce category IDs and variant references additively. Reconcile inventory and balances before any cutover.

### Phase 2 additions

Customer, Staff and Manager have numeric sessionVersion (default zero). Old tokens imply zero until revocation. Customer and Staff use Mongoose optimistic concurrency. Existing pending plaintext OTPs require a fresh challenge. Customer pendingEmail, emailChangeDigest and emailChangeExpiry are omitted from queries by default. Products have optional archivedAt and tighter price/stock validators. New order numbers use an ObjectId-derived suffix; old numbers remain intact. Order checkoutKey and checkoutFingerprint support a unique partial compound index on customer and checkoutKey for string keys. Existing orders without keys remain compatible. collectedAt records new explicit cash confirmation. Before rollout verify replica-set topology, index creation and historical counter reconciliation on staging. No historical backfill executed.

ChallengeWindow contains an HMAC-derived account and purpose identifier, count, and expiresAt with a TTL index. Expired windows reset in the atomic update even if TTL cleanup has not yet run.

Run `node scripts/checkCustomerEmails.js` from backend against an approved staging copy to count normalized collisions, noncanonical strings and empty emails. Exit 2 means review is needed. The preflight suppresses identifiers and disables index and collection creation. Existing legacy sparse indexes and historical documents require an operator-reviewed migration: verify the backup, normalize under a controlled write window, recheck counts, then build and verify a named unique partial index on string emails. Test inserts without email and duplicate rejection before restoring writes. The development suite exercises this index on an isolated collection. Production changes have not been applied.

### Phase 5 category taxonomy

`Category` stores an immutable unique slug, a display name, an optional immutable top-level parent slug, an active flag, and sort position. Existing plant-category slugs remain valid through virtual defaults. Editing a legacy category creates an override. Products and historical orders retain their current string category values, so catalogue deployment requires no category backfill. Each tree has at most two levels. Disabling a category removes it and its children from navigation and prevents new assignments. Existing listings and historical orders remain accessible. Product archiving controls item availability.

Products support optional botanical names, normalized SKU and private purchase cost. The SKU unique partial index includes populated strings and leaves existing products without SKU valid. Purchase cost is omitted by default and exposed only in pricing-authorized administration.

Variants are separate Product records with an immutable optional `variantOf` root ID, required variant label and unique SKU for children, and independent stock and price. The same Product ID continues through checkout, cancellation and stock alerts. Existing records default to a piece. Pot, pack and bag are counted in whole units. Each variant is published or archived independently. New order lines snapshot SKU, variant label and unit without rewriting historical orders.

### Phase 8 stock and POS

StockMovement stores product, signed delta, before and after balances, movement kind, actor or related order/sale, and an optional reason. It is appended with the Product update. POS sales preserve line descriptions, quantity, SKU, and integer-paise charges and tender. Unique actor/idempotency and UPI reference indexes protect replay. PosDay records totals and reconciliation for the local business date. Existing stocks retain their observed balances. No fabricated opening movements are generated for historical products.

Batch tracking is enabled at zero-balance SKU creation. StockBatch is uniquely identified by product and lot code, with an immutable expiry date if one exists. Online and POS lines preserve actual lot allocations. Returns restore the exact recorded lots, including expired stock into the physical balance. Legacy SKUs retain count-based stock without a batch migration.
