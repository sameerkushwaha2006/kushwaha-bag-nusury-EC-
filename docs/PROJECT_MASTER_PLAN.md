# Nursery platform master plan

## 2. Existing Project

Business Name: Kushwaha Baag Nursery

Repository: sameerkushwaha2006/kushwaha-bag-nusury-EC-

Base Branch: main

Existing technology stack includes:

- React
- Vite
- Node.js
- Express.js
- MongoDB
- Mongoose
- JWT authentication
- Cloudinary
- Brevo
- Vercel
- Render

The Codex cloud development environment has already been configured and published.

Frontend and backend dependency installations, frontend production build, local MongoDB connectivity and basic API checks have passed.

Verify all existing functionality through a separate repository audit before making implementation decisions.

Do not unnecessarily rewrite working functionality.

## 3. Business Overview

The nursery operates both online and offline.

There are only three internal people available to manage the business initially:

- Owner
- Manager
- Staff / Mali

The system must reduce their workload rather than create unnecessary operational complexity.

The business sells plants, gardening products and fertilizers, and provides paid gardening and consultation services.

## 24. Architecture and Engineering Principles

Prefer a maintainable modular architecture.

Reuse the existing MERN stack wherever appropriate.

Use:

- Clear module boundaries
- Reusable frontend components
- Service and controller separation
- Database schema validation
- Consistent API responses
- Centralized error handling
- Structured logging
- Appropriate database indexes
- Pagination
- Efficient queries
- Transactional consistency
- Automated testing
- Environment-specific configuration

Do not introduce Kubernetes, unnecessary microservices, complex distributed systems or expensive infrastructure without a demonstrated requirement and approval.

The application should remain manageable by a small business.

## 25. Budget and Deployment

Development budget: Free or minimum possible.

Production infrastructure preference: AWS.

Use existing free development resources where appropriate.

Evaluate actual pricing and limitations before choosing production infrastructure.

Deployment planning must include:

- AWS infrastructure options
- Domain purchase
- DNS
- HTTPS certificates
- Database hosting
- Image storage
- Email delivery
- Payment gateway
- Environment secrets
- CI/CD
- Monitoring
- Logging
- Backups
- Disaster recovery
- Cost alerts

Do not purchase, provision paid infrastructure or deploy to production without explicit approval.

## 26. Permanent Project Documentation

During the documentation phase, create and maintain:

- AGENTS.md
- docs/PROJECT_MASTER_PLAN.md
- docs/BUSINESS_REQUIREMENTS.md
- docs/ROLE_PERMISSIONS.md
- docs/ARCHITECTURE.md
- docs/DATABASE_SCHEMA.md
- docs/API_DOCUMENTATION.md
- docs/UI_DESIGN_SYSTEM.md
- docs/AI_ML_PLAN.md
- docs/SECURITY.md
- docs/TESTING.md
- docs/ROADMAP.md
- docs/PROGRESS.md
- docs/DEPLOYMENT.md
- docs/CHANGELOG.md

These documents will act as persistent project context across future Codex tasks.

Update relevant documentation after every approved implementation phase.

Proceed sequentially on the development branch. The latest authorization permits work across phases. Stop before spending, provisioning production, deployment, destructive migrations or permanent loss of important functionality.
