Duck PKI demo — public certificates only. Never install the root in a system trust store.
Default evaluation date: 2026-12-02.
complete-chain.pem: leaf, intermediate, root.
missing-intermediate.pem: leaf and root only.
expired-chain.pem: expired leaf, intermediate, root.
self-signed.pem: standalone TLS leaf.
All keys generated locally for this fixture; no private keys exported. No revocation service. Explicit demo anchor selection is not system trust.
