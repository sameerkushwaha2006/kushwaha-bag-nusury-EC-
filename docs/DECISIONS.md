# Architecture decisions

1. Retain the existing MERN application and identifiers to preserve historical orders.
2. Design transaction semantics before POS. A single-document stock decrement alone cannot commit order, redemption and customer changes together.
3. Keep the Owner distinct from legacy Managers. Provision privileged users through controlled operations.
4. Use isolated MongoDB replica sets during integration tests. Production migrations and deployment require separate approval.
