# An independent buyer for one local GET

Run in this folder on Linux x86-64 with Node 24 and npm. The pinned Anvil binary is specific to that runner. No sibling checkout, AiFinPay package, hosted RPC, funded wallet or persistent signing material is needed. Keep the example isolated from SDK installation and merchant deployments.

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm test
npm run demo
```

The demo starts an ephemeral local EVM (31337), creates test-only identities in memory and deploys a six-decimal ERC-3009 fixture. The resource server publishes discovery on both well-known paths. The buyer in `buyer.mjs` uses the upstream x402 v2 client and fetch wrapper. Its independent approval callback checks one invoice against the approved resource, merchant, asset, runtime pin, terms, expiry and budget. A public profile requires no Passport.

Compare the discovery amount, exact transfer, signed receipt, balance changes excluding gas, and response digest. The launch profile charges zero protocol fee. The demo checks the repeated response against the first result and verifies that execution and debit happened once. It prints only test evidence. If a signed request ends without a verified response, the error exposes an in-memory `reconcile()` method to repeat the same authorization. This handle cannot survive a buyer process restart. Never submit a fresh authorization while an earlier result is uncertain.

The example prepares a side-effect-free result before settlement and releases it after confirmation. A single-process SQLite journal supports lookup after restart with the same issuer, port, path and chain. A broadcast without evidence remains pending for reconciliation. HTTP finish means the server completed its response. The test also checks the bytes the buyer received. This exercise covers neither distributed recovery nor commercial reporting, AIFP-1 batch settlement or public network availability. See [deployment evidence](../../docs/deployment-evidence.md).

Adapted from [the SDK prototype](https://github.com/AiFinPay/sdk/tree/2bd0b1ad3a4788dc50705715a70a960771e3e755/examples/rc2-local-payment) and its request binding helper. The upstream MIT notice is in [LICENSE.sdk](LICENSE.sdk). The Solidity test asset retains its SPDX notice.
