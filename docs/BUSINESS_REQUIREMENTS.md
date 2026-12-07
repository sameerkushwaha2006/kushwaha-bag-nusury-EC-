# Business requirements

## 3. Business Overview

The nursery operates both online and offline.

There are only three internal people available to manage the business initially:

- Owner
- Manager
- Staff / Mali

The system must reduce their workload rather than create unnecessary operational complexity.

The business sells plants, gardening products and fertilizers, and provides paid gardening and consultation services.

## 4. Product Categories

Support dynamic categories and subcategories.

### Plants

- Indoor plants
- Outdoor plants
- Flowering plants
- Fruit plants
- Medicinal plants
- Ornamental plants
- Seasonal plants
- Bonsai plants
- Cactus and succulents
- Climbers and creepers
- Hanging plants
- Aquatic plants
- Bamboo plants
- Religious and Vastu plants
- Fragrant plants
- Shade plants and trees
- Avenue trees
- Shrubs and hedges
- Vegetable saplings
- Other plant varieties

### Gamla and Planters

- Clay pots
- Plastic pots
- Ceramic pots
- Cement pots
- Hanging pots
- Designer pots
- Fiberglass pots
- Metal pots
- Self-watering pots
- Bonsai pots
- Grow bags
- Railing planters
- Rectangular planters
- Pot stands

Support different sizes, colours, materials, shapes and designs.

### Seeds

- Flower seeds
- Summer flower seeds
- Winter flower seeds
- Vegetable seeds
- Herb seeds
- Grass seeds
- Bulbs
- Other available seeds

### Khad and Fertilizers

- Organic fertilizers
- Vermicompost
- Cow dung manure
- Compost
- Neem cake
- Chemical fertilizers where legally permitted
- Liquid fertilizers
- Micronutrients
- Biofertilizers
- Other available fertilizers

Support packet-based, bag-based, weight-based and loose-quantity sales.

### Soil and Growing Media

- Garden soil
- Potting mix
- Cocopeat
- Perlite
- Vermiculite
- Sand
- Mulch
- Other growing media

### Gardening Tools and Accessories

- Gardening tools
- Watering equipment
- Gardening gloves
- Plant supports
- Shade nets
- Seedling trays
- Irrigation accessories
- Plant protection products
- Garden decoration products
- Gardening kits

These categories represent supported catalogue possibilities, not confirmed existing stock.

The Owner and authorized Manager must be able to add, edit, disable and organize categories without developer involvement.

## 5. Paid Gardening Services

Support the following configurable services:

- Book a Mali
- Garden maintenance
- Monthly maintenance
- Plantation
- Repotting
- Pruning and trimming
- Fertilizer application
- Garden cleaning
- Plant treatment
- Lawn maintenance
- Terrace gardening
- Balcony gardening
- Home gardening
- Office gardening
- Garden renovation
- New garden development
- Landscaping
- Plant disease consultation
- Expert home visits
- Garden planning consultation

Support configurable pricing models:

- Hourly
- Half-day
- Full-day
- Per visit
- Per plant
- Monthly subscription
- Fixed-price service
- Custom quotation
- Labour plus materials

Do not hardcode service prices.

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

## 7. Customer Website

Provide a premium, responsive e-commerce website.

Main navigation should include:

- Home
- Plants
- Gamla and Planters
- Seeds
- Khad and Fertilizers
- Soil and Gardening Tools
- Book a Mali
- Plant Doctor
- Garden Development
- Offers
- Contact and Support

Keep navigation organized and avoid overcrowding.

Customer functionality:

- Product browsing
- Product search
- AI-assisted search
- Dynamic filters
- Product variants
- Product photographs
- Plant care instructions
- Product recommendations
- Wishlist
- Shopping cart
- Coupons
- Checkout
- Online payments
- Cash on delivery where enabled
- Local delivery
- Store pickup
- Order tracking
- Order history
- Invoices
- Reviews and ratings
- Return and refund requests
- Saved addresses
- Mali booking
- Paid consultations
- Garden development requests
- Quotation approval
- Notifications
- AI customer support
- Human support escalation

Customers must only access their own private records.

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

## 11. Product Management

The Owner and authorized Manager can add, edit and publish products.

Support:

- Product name
- Botanical name where applicable
- Category and subcategory
- Product photographs
- Description
- SKU
- Product variants
- Size
- Colour
- Material
- Weight
- Purchase cost
- Selling price
- Discounted price
- Stock quantity
- Stock unit
- Supplier
- Tax configuration
- Seasonal availability
- Sunlight requirements
- Watering requirements
- Maintenance requirements
- Plant care instructions
- Delivery restrictions
- Product status

Provide AI-assisted product identification, descriptions and care instructions, subject to human verification.

Support bulk product import using CSV or Excel, product duplication and draft products.

Do not expose purchase costs or confidential business data to customers.

## 12. Inventory Management

Maintain one central inventory for online and offline sales.

Support:

- Stock received
- Stock sold
- Reserved stock
- Available stock
- Damaged stock
- Dead plants
- Returned stock
- Stock adjustments
- Low-stock alerts
- Out-of-stock status
- Supplier purchases
- Inventory movement history
- Product variants
- Different units of measurement
- Batch and expiry tracking where applicable

Prevent negative stock, overselling and duplicate inventory updates.

Use appropriate concurrency controls and atomic database operations.

## 13. POS and Offline Sales

Provide a simple point-of-sale billing system for physical nursery customers.

The Owner and authorized Manager can:

- Search and select products
- Enter quantities
- Sell loose fertilizers by weight
- Apply authorized discounts
- Apply eligible coupons
- Add gardening services
- Create combined product and service invoices
- Accept cash, UPI or other configured payments
- Print or share invoices
- Record customer details when required
- Process authorized returns
- Complete daily cash closing

Walk-in customers should not be forced to create online accounts.

POS transactions must update the same inventory used by online orders.

## 14. Coupon and Offer Management

The Owner has full coupon control.

The Manager can create and manage coupons only within granted permissions and discount limits.

Support:

- Percentage discounts
- Fixed-amount discounts
- Minimum purchase value
- Maximum discount amount
- Product-specific coupons
- Category-specific coupons
- Service-specific coupons
- First-order coupons
- Festival offers
- Free delivery coupons
- Expiry dates
- Usage limits
- Per-customer limits
- Scheduled activation
- Enable and disable coupons
- Coupon usage reports

Automatic coupons must follow Owner-approved rules.

AI can suggest offers but cannot independently authorize financial discounts.

Validate all discounts on the backend.

## 15. Mali Booking System

Customer workflow:

1. Select a gardening service.
2. Enter service location.
3. Select preferred date and time.
4. Describe requirements.
5. Upload photographs if needed.
6. Submit booking request.
7. Manager checks availability.
8. Manager confirms pricing or quotation.
9. Customer accepts and pays according to the configured policy.
10. Manager assigns Mali.
11. Mali performs the work.
12. Work completion is recorded.
13. Invoice is generated.
14. Customer provides feedback.

Prevent double bookings.

Account for nursery maintenance duties, travel time and existing assignments.

## 16. Plant Doctor and Paid Consultation

Provide free preliminary AI plant care guidance.

For detailed diagnosis or professional assistance, provide paid consultation.

Support:

- Plant photographs
- Symptoms
- Plant history
- Consultation request
- Phone consultation
- Video consultation where available
- Expert home visit
- Consultation fee
- Appointment scheduling
- Treatment recommendations
- Consultation history
- Follow-up requests
- Separate treatment and material charges

A qualified person must verify professional diagnosis and treatment recommendations.

AI must communicate uncertainty and must not present preliminary disease identification as guaranteed diagnosis.

## 17. New Garden Development

Customers can submit requests for developing a new garden.

Collect:

- Customer requirements
- Location
- Available space
- Photographs
- Garden type
- Preferred plants
- Estimated budget
- Preferred timeline

Workflow:

1. Customer submits request.
2. Manager confirms consultation availability and charges.
3. Customer pays the consultation fee where applicable.
4. Expert reviews requirements or conducts a site visit.
5. Owner or authorized Manager prepares a quotation.
6. Customer approves the quotation.
7. Advance payment is recorded where required.
8. Materials and labour are scheduled.
9. Mali performs assigned work.
10. Project progress is recorded.
11. Final payment and invoice are completed.

Track material costs, labour costs, transportation, revenue and project profitability.

## 18. Payments

Compare Razorpay and Cashfree before selecting the final payment gateway.

Do not activate a paid service or production payment integration without approval.

Support:

- UPI
- Cards
- Net banking where available
- Cash on delivery
- Offline cash payments
- Offline UPI payments
- Consultation payments
- Service payments
- Advance payments
- Remaining balance payments
- Refunds

Implement secure server-side payment verification, webhook signature validation, idempotency, payment reconciliation and duplicate-payment prevention.

Use sandbox credentials during development.

Never store raw card details.

## 19. Supplier and Accounting Management

Provide simplified accounting suitable for a small nursery business.

Support:

- Supplier records
- Purchase records
- Purchase costs
- Supplier payments
- Outstanding balances
- Sales records
- Service income
- Expenses
- Discounts
- Refunds
- Cash transactions
- Online transactions
- Profit and loss reports
- Daily, monthly and yearly summaries
- Tax and GST configuration where applicable
- Invoice generation
- Report export

Keep product sales, gardening services, consultation income and garden project income distinguishable.

Financial calculations must be deterministic and auditable, not generated by an LLM.

## 20. AI Customer Support

Implement an AI-first support system.

The AI assistant should answer questions using verified nursery information, product data, service details, FAQs and relevant business policies.

Use RAG where it provides meaningful value.

Workflow:

1. Customer contacts support.
2. AI attempts to resolve the issue.
3. AI accesses only authorized information.
4. If unresolved, or if the customer requests human support, create a support ticket.
5. Generate a concise conversation summary.
6. Send an email notification through Brevo to the Owner or configured support recipient.
7. Show the ticket in the authorized dashboard.
8. Owner or Manager responds.
9. Customer receives the response and notification.
10. Track ticket status and history.

AI must not independently issue refunds, change prices, modify orders or perform unauthorized administrative actions.

Protect against prompt injection, sensitive data leakage and unauthorized tool execution.

## 21. AI and ML Features

Implement AI and ML incrementally based on actual business value.

Potential features:

- AI customer support
- RAG knowledge assistant
- AI plant identification
- Preliminary plant disease detection
- Plant care assistant
- Natural-language product search
- Personalized product recommendations
- AI product description generation
- Gardening recommendations
- AI business summaries
- Inventory demand forecasting
- Seasonal sales forecasting
- Low-stock recommendations
- Sales trend analysis
- Customer feedback analysis

Use Python and FastAPI for separate AI functionality only when technically justified.

Do not introduce unnecessary microservices or complex infrastructure.

Use simple deterministic approaches before advanced ML where appropriate.

Do not claim accurate forecasting without sufficient historical data.

Evaluate model accuracy, latency, cost, reliability and privacy.
