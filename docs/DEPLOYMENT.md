# Deployment and recovery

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

Local development uses Vite and Express. Separate VITE_API_URL, MONGODB_URI, JWT_SECRET, CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET and BREVO_API_KEY by environment. MongoDB multi-document transactions require a replica set. Restore backups into a separate database and reconcile order counts and stock before traffic cutover.
