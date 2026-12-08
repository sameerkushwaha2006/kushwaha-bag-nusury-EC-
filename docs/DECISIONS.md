# Architecture decisions

1. Retain the existing MERN application and identifiers to preserve historical orders.
2. Design transaction semantics before POS. A single-document stock decrement alone cannot commit order, redemption and customer changes together.
3. Keep the Owner distinct from legacy Managers. Provision privileged users through controlled operations.
4. Use isolated MongoDB replica sets during integration tests. Production migrations and deployment require separate approval.

Phase 2 uses whole-account logout as an interim session model. OTPs are HMAC digests scoped by the server secret. Cash is recognized only on an explicit staff confirmation, and legacy delivered/paid COD records remain in reports. Revenue summaries group paid delivered orders by delivery date. Stock, coupon redemption, order, counters and notification creation commit together. Mail and low-stock checks run after commit. Existing rupee-valued storage remains readable while calculation uses integer paise.

## Phase 13 payment sandbox

Razorpay and Cashfree both offer hosted INR checkout, test credentials, gateway order creation, signed webhooks and refunds. Razorpay Checkout requires a server-created order ID. Cashfree creates a server order and returns a payment-session ID. Cashfree documents a timestamp plus the raw request body in its webhook signature scheme. Razorpay documents a raw-body HMAC and a separate webhook secret. Each integration needs stable app-side payment identifiers and reconciliation after network failures.

Razorpay is selected for the local sandbox because a single hosted Checkout integration covers the existing merchandise, booking and project flows with server-created INR orders. Confirm merchant eligibility, enabled modes, settlement timing, operational refund rules and pricing before selecting a live provider. Provider documentation requests from this execution environment returned HTTP 403, so account terms and live capabilities were not verified.

- [Razorpay Checkout](https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/integration-steps/)
- [Razorpay webhook verification](https://razorpay.com/docs/payments/webhooks/validate-test/)
- [Cashfree Create Order](https://www.cashfree.com/docs/api-reference/payments/latest/orders/create)
- [Cashfree webhook verification](https://www.cashfree.com/docs/payments/online/webhooks/signature-verification)
