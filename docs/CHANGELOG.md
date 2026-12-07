# Change log

Development baseline: permanent project guidance, phase tracker, source inventories and Phase 0 evidence.

* Secured legacy Manager bootstrap, account recovery, staff order permissions and employee mutation scope. Added verified email changes, session invalidation, auth throttling and pending-registration retries.
* Added transactional checkout, combined duplicate quantities, shared coupon math, request idempotency, order transitions and exactly-once cancellation effects. Added explicit COD collection, archived products and internal detail lookup.
* Fixed confirmation and profile routes and duplicate display style. Updated dependency locks within compatible ranges.
* Persisted per-account send and verification budgets for registration, recovery and email changes. Concurrent requests across API processes share the same MongoDB limit.
* Replaced legacy image adapter with bounded Sharp normalization and compensating cleanup. Updated the build and runtime dependencies, configured CORS_ORIGINS, sanitized controller errors and verified both package audits plus mobile/desktop route smoke checks.
