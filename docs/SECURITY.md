# Security and release controls

## 23. Security Requirements

Implement production-grade security.

Include:

- Secure authentication
- Password hashing
- Role-based access control
- Backend authorization
- Secure session and token handling
- Input validation
- Rate limiting
- OTP expiry and attempt limits
- Protection against NoSQL injection
- XSS protection
- CSRF protection where applicable
- Secure CORS configuration
- HTTPS
- File upload validation
- Secret management
- Payment security
- Audit logging
- Account deactivation
- Session revocation
- Data privacy
- Database backup and recovery
- Secure error handling

Never expose secrets, credentials or private customer data.

Never commit environment files containing real credentials.

Application tokens currently use browser storage. Treat session revocation, administrative bootstrap, OTP rotation and least-privilege response projections as Phase 2/4 priorities.
