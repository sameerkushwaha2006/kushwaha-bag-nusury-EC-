# Authorization model

## 6. Customer Roles and Authentication

Support four main roles:

1. Customer
2. Owner
3. Manager
4. Staff / Mali

### Customer Authentication

- Continue with Google using secure OAuth/OIDC.
- Email and password registration.
- Email OTP verification.
- Forgot password.
- Secure password reset.
- Secure account linking.
- Session management.
- Logout.

Customers can browse the website without logging in.

Require authentication for checkout, paid service bookings and private account information.

Google registration must never automatically grant employee or administrative permissions.

### Employee Authentication

Provide a separate employee login interface.

The Owner creates Manager and Staff accounts.

Employees cannot publicly register themselves or select their own roles.

Support secure account activation, password setup, password reset, account deactivation and session revocation.

The initial Owner account must be securely provisioned without public registration.

Implement additional protection for privileged accounts.

All permissions must be enforced by the backend, not merely hidden in the frontend.

## 8. Owner Dashboard

The Owner has complete authorized business control.

Provide:

- Business overview
- Online and offline sales
- Revenue and profit reports
- Product management
- Category management
- Inventory management
- Pricing control
- Employee account management
- Employee permissions
- Order management
- POS billing
- Coupon management
- Supplier management
- Purchase management
- Expenses
- Payments and refunds
- Mali bookings
- Plant Doctor consultations
- Garden development projects
- Quotations
- Customer complaints
- Customer management
- Accounting reports
- AI business summaries
- Website settings
- Business settings
- Activity and audit logs

The Owner can perform all normal business operations and control the Manager's permissions.

## 9. Manager Dashboard

The Manager handles daily business operations.

Provide:

- Add and edit products
- Upload product photographs
- Manage product categories
- Manage product variants
- Update inventory
- Manage online orders
- POS billing for walk-in customers
- Assign packing tasks
- Coordinate local deliveries
- Manage Mali bookings
- Schedule gardening services
- Manage consultation requests
- Prepare quotations
- Assign Staff tasks
- Handle customer support
- Record supplier purchases
- Record daily expenses
- Manage authorized coupons
- Handle authorized returns and refunds
- Daily cash closing

The Owner must be able to restrict sensitive actions such as price changes, discounts, refunds, product deletion and financial access.

## 10. Staff / Mali Dashboard

Provide a simple mobile-first dashboard.

Support Hindi and English interfaces where practical.

Features:

- Today's assigned tasks
- Watering tasks
- Pruning tasks
- Fertilizer application
- Plant maintenance
- Product packing
- Plant counting
- Report damaged or dead plants
- Upload photographs
- Assigned customer bookings
- Customer garden visits
- Assigned treatment tasks
- Mark tasks as started or completed
- Work completion evidence
- Task notifications

Staff must not access confidential financial records, supplier costs, administrative settings or unrestricted customer information.

Do not require the Mali to perform complicated administrative operations.

Legacy Manager and Staff occupy different collections. Never implicitly promote either to Owner. Link employee assignment scope and customer ownership in backend queries.

Managers need explicit Coupons permission and Owner-configured percentage and rupee caps. A Manager can list and edit only coupons they issued. Their coupons become unavailable on checkout if the Manager is deactivated, loses permission, or the coupon exceeds a newly reduced cap. Legacy staff coupon controls are limited to installations without an Owner account.
