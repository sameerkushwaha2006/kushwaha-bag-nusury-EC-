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

### Owner and employee onboarding

Run `node scripts/provisionOwner.js` from the backend on a trusted terminal. Provide `OWNER_NAME`, `OWNER_EMAIL`, `MONGODB_URI` and `OWNER_TOTP_SECRET` via approved environment configuration. The secret is unpadded uppercase Base32 from at least 20 random bytes. Store it securely and enroll the same secret in the Owner's authenticator using SHA-1, six digits and a 30-second period. Pass the password on standard input without echo, as with the legacy Manager provisioning script. Owner login is at `/owner/login`. Keep a secure offline recovery procedure for the authenticator.

The Owner distributes private one-time employee activation links directly. They expire in 24 hours. Resetting a password through the Owner immediately deactivates the employee, revokes old sessions and replaces the invitation. Review and apply least-privilege permissions to legacy managers after provisioning. Owner provisioning disables legacy Manager staff mutations. Previously provisioned Manager and Staff identities remain in their original collections, and no account is promoted automatically.

### Customer Google sign-in

Set backend `GOOGLE_CLIENT_ID` to the Google Identity Services web client ID and register the storefront origin in Google's configuration. The UI discovers the client ID from the API and stays hidden when it is unset. The backend verifies Google ID token signatures and audience, requires an authoritative verified Gmail or Workspace email, and consumes a five-minute nonce once. A matching email never links an identity by itself. Link from an authenticated customer profile using the current password and the matching verified Google email. Changing the verified email clears the existing Google link.

New Google customers supply a unique phone for checkout. Existing deployments should complete the documented normalized-email preflight and staged unique index before enabling live sign-ups. The Google subject has an independent unique partial index.
