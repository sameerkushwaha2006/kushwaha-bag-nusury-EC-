# Architecture decisions

1. Retain the existing MERN application and identifiers to preserve historical orders.
2. Design transaction semantics before POS. A single-document stock decrement alone cannot commit order, redemption and customer changes together.
3. Keep the Owner distinct from legacy Managers. Provision privileged users through controlled operations.
4. Use isolated MongoDB replica sets during integration tests. Production migrations and deployment require separate approval.

Phase 2 uses whole-account logout as an interim session model. OTPs are HMAC digests scoped by the server secret. Cash is recognized only on an explicit staff confirmation, and legacy delivered/paid COD records remain in reports. Revenue summaries group paid delivered orders by delivery date. Stock, coupon redemption, order, counters and notification creation commit together. Mail and low-stock checks run after commit. Existing rupee-valued storage remains readable while calculation uses integer paise.
