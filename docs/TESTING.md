# Verification strategy

Use isolated MongoDB data, with a replica set for checkout concurrency. Exercise signed-in and unauthorized requests, conflicting sales, retries, duplicate coupons and cancellation. Build frontend with npm run build. Check backend syntax and run node --test from backend. Provider mocks verify local contracts only. Record live provider verification separately.

### Isolated transactional test environment

The test runner connects only to the fixed loopback address on port 27171 when NURSERY_TEST_DB=1 is supplied. Each integration test creates a random nursery_test database and removes only its own database on completion. Email is mocked. From backend run `NURSERY_TEST_DB=1 npm test`. Without this flag database suites are skipped.

Start the existing nursery-qa-rs container if stopped. On a fresh machine initialize the following dedicated test container once, and wait for db.hello().isWritablePrimary before testing.

```sh
docker run -d --name nursery-qa-rs -p 127.0.0.1:27171:27171 mongo:8.0 --replSet nurseryTest --port 27171 --bind_ip_all
docker exec nursery-qa-rs mongosh --quiet --port 27171 --eval 'rs.initiate({_id:"nurseryTest",members:[{_id:0,host:"127.0.0.1:27171"}]})'
```

For the shared Cloud test replica set, run one MongoDB regression suite at a time with `NURSERY_TEST_DB=1 npm test -- --test-concurrency=1`. Overlapping suites exhausted the test container's descriptor limit during Phase 8.
