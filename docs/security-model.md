# Security Model

## Assets protected

- payer funds and signing keys;
- merchant/provider entitlement and provider-defined price;
- payment requirements, route pins, fee profile and receipts;
- ledger integrity and replay state;
- resource access and quota state;
- agent policy and identity bindings.

## Threats and controls

| Threat | Required control |
|---|---|
| Malicious quote changes payee or amount | Bind fields; compare against trusted policy and route registry |
| Fee confusion reduces provider amount | Bind `route_class` and fee profile; current AIFP-2 is provider-preserving at 0%; future non-zero fees must be payer-side/on-top in a new versioned profile |
| Wrong-chain signing | CAIP-2/chain-id check from the connected RPC and wallet |
| Counterfeit or wrong-decimal token | Independent token allowlist and on-chain decimals check |
| Stale or malicious contract | Address + runtime hash + economics pin before signature |
| Replay or double receipt | Unique payment ID, nonce, expiry and atomic consume |
| Fake transaction hash | Semantic RPC/program verification and finality policy |
| ABI mismatch | Canonical ABI artifact and calldata conformance vectors |
| Server failure after settlement | Durable reconciliation state; never charge again automatically |
| Facilitator compromise | Facilitator cannot override independent pins or wallet policy |
| Indexer reorg/finality error | Confirmation depth/finality, rollback and reconciliation |
| Route confusion | Explicit `route_class`, economics and contract profile |

## Key custody

AIFP-2 is non-custodial by default. Signing happens in the payer wallet boundary. Backend services may construct unsigned transaction plans and broadcast signed payloads, but must not receive raw private keys or recovery phrases.

## Current economics safety rule

For AIFP-2 `0.1`, `fee_bps = 0`, so the provider receives `amount_atomic` in full and the payer total is the same `amount_atomic`.

A future positive AIFP-2 fee must not be enabled by changing the current v1.3 gross splitter to a positive deduction. A fee-bearing version must bind provider amount, protocol fee amount and payer total independently so the provider amount remains unchanged.

## Verification rule

```text
client claim
≠ proof

authoritative chain/program data
+ canonical route definition
+ finality policy
+ replay state
= verified settlement
```

## Audit status

Internal and automated reviews do not replace an independent external audit. Each production route must publish reviewer approval, frozen artifact evidence and paid E2E acceptance before activation.

