# AWS deployment and recovery handoff

Phases 10–19 were developed on `development/nursery-platform`. Before provisioning, the Owner needs to approve the AWS account, architecture, expected monthly and peak costs, data retention, domain and maintenance window.

## Proposed architecture

| Component | Initial plan | Decision to confirm |
| --- | --- | --- |
| Frontend | Private S3 bucket behind CloudFront with Origin Access Control. Publish only `frontend/dist`. | Route `/api/*` to the API without caching. Rewrite only extensionless frontend navigation to `index.html` and preserve API errors. |
| API | ECS Fargate service in Mumbai behind an Application Load Balancer, with images in ECR. | Compare a single AWS VM for a smaller baseline bill. Include the cost of tasks, load balancer, network connectivity, storage, registry, logs and egress. A single VM requires manual patching, recovery and scaling. |
| Database | Managed MongoDB replica set such as Atlas on AWS in the same region. | Confirm network allowlists or private access, backup/PITR and restore rights. Run the transaction, aggregation and recovery suite before considering a different Mongo-compatible database. |
| Images | Retain Cloudinary for the public catalogue. Sensitive booking and project photos stay in authenticated database assets. | Price storage, bandwidth, backups and retention before migrating. |
| DNS and TLS | Reuse an approved domain or request approval before purchase. Configure Route 53 or the existing DNS provider. | Issue a CloudFront certificate in `us-east-1`, with a regional ACM certificate for the API origin. Require HTTPS, restrict direct origin access and verify DNS renewal records. |
| Email and payments | Keep Brevo and the Razorpay test integration for staging. | Verify Brevo sender ownership and SPF/DKIM/DMARC. Complete actual provider delivery and sandbox tests. The app currently accepts only Razorpay test keys, so live payments require a separate approved change. |

Confirm current region pricing with expected traffic, database size, retention and availability. Include egress, domain renewals, provider subscriptions and staging. Configure AWS Budget and Cost Anomaly Detection alerts before starting an approved workload. Alerts notify and do not cap costs. [AWS Pricing Calculator](https://calculator.aws/) · [AWS Budgets](https://aws.amazon.com/aws-cost-management/aws-budgets/)

## Release checks

1. Use Node.js 24 and run `npm ci` in both packages. Run `NURSERY_TEST_DB=1 npm test -- --test-concurrency=1` in `backend` against the isolated replica set. Run `npm audit --omit=dev` for both packages and `npm run build` in `frontend`.
2. Build the API with `docker build -t nursery-api:local backend`. The Dockerfile installs production dependencies and runs as the unprivileged Node user. Keep environment files out of the image. If the build network uses a trusted registry proxy, pass its CA with `--secret id=npm_ca,src=/path/to/trusted-ca.crt`. Keep TLS validation enabled. Verify `/healthz` and `/readyz` in a disposable environment. Readiness requires a MongoDB connection.
3. A future CI release pipeline should gate packaging on tests, audits and builds. Use isolated fixtures for each job, Git commit or image digest as the artifact identity, short-lived AWS OIDC credentials and manual environment approval before release. No hosted CI or AWS release workflow was enabled from this branch.
4. Store runtime secrets in Secrets Manager or encrypted SSM parameters. Use separate MongoDB, JWT, Owner TOTP, Cloudinary and Brevo credentials per environment. Set `CORS_ORIGINS` to exact HTTPS frontend origins and generate a random `JWT_SECRET` at least 32 characters long. Configure `TRUST_PROXY_HOPS` only after validating the proxy path and restricting direct access.
5. Configure the staging distribution to forward `Authorization`, `Content-Type`, `Idempotency-Key` and webhook signature headers intact. Preserve the raw webhook bytes. Enable the stock alert schedule on one instance and set `STOCK_ALERTS_ENABLED=false` on other instances.
6. Before cutover, verify Owner and customer sign-in, photos, POS, stock, appointments, support, delivery, pickup and payment scenarios. Register exact OAuth origins if Google sign-in is used. Complete real-provider sandbox checks before considering live payments.

## Monitoring and recovery

- Monitor API 5xx rate, latency, target health, database capacity, payment reconciliation and support email failures. Assign owners for operational and billing alerts.
- Ship logs to CloudWatch with restricted access and a fixed retention period. Keep customer contact data, authorization headers and secrets out of logs.
- Enable encrypted managed backups and PITR where available. Retain immutable API images and version frontend releases. Track Cloudinary assets, secrets and DNS separately from database backups.
- Rehearse restore in a separate database. Compare order and customer counts, supplier balances, payment records and stock movements. Verify inventory saleability and appointment conflicts. Agree on recovery objectives from a measured restore.
- Roll back app code using the previous API image and frontend build. Retain additive fields and indexes. Restore database data only through a separately approved recovery procedure, because older snapshots can miss orders and payments accepted after the snapshot.

Production deployment, domain purchase, DNS changes, paid provisioning and live payment activation remain deferred.
