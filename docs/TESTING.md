# Verification strategy

Use isolated MongoDB data, with a replica set for checkout concurrency. Exercise signed-in and unauthorized requests, conflicting sales, retries, duplicate coupons and cancellation. Build frontend with npm run build. Check backend syntax and run node --test from backend. Provider mocks verify local contracts only. Record live provider verification separately.
