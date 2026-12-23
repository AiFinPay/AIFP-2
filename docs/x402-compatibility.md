# x402 v2 Compatibility Profile

AIFP-2 supports standard x402 v2 request/response headers while retaining AiFinPay-owned policy, route registry, verification and receipt controls.

## Headers

| Header | Direction | Encoding |
|---|---|---|
| `PAYMENT-REQUIRED` | server → client with HTTP 402 | Base64 JSON |
| `PAYMENT-SIGNATURE` | client → server on retry | Base64 JSON |
| `PAYMENT-RESPONSE` | server → client after processing | Base64 JSON |

Version 1 `X-PAYMENT` and `X-PAYMENT-RESPONSE` headers are legacy compatibility only and MUST NOT be emitted by the v2 profile.

## Current exact-payment support

| Profile | Status | Notes |
|---|---|---|
| EVM exact | Source candidate | CAIP-2 networks; EIP-3009 authorization for compatible tokens |
| SVM exact | Planned/conformance pending | Must bind mint, destination, amount and instruction semantics |
| `upto` payments | Unsupported | Fail closed |
| batch payments | Unsupported | Fail closed |
| non-EVM standard adapters | Unsupported | Native AIFP-2 profiles may exist separately |

## AIFP-2 economics in x402 flows

The `amount` in a standard x402 offer is the provider's price plus the stated network cost, if the profile has one. An unmodified x402 client pays exactly that, and its own spending limit applies to that number.

```text
amount              = provider-defined price + network_cost_amount
protocol_fee_amount = floor(price × fee_bps / 10000)
provider_amount     = price − protocol_fee_amount
```

Under profile `0.1` the fee is 0%. Profile `x402-gross-1` carries a per-merchant fee of 0–5%; its rules are in [the specification](protocol-specification.md#52-profile-x402-gross-1).

The `exact` scheme has one recipient and no fee field. The profile therefore uses a `payTo` address that commits to the split, and shows the breakdown in `extra` (`providerAmount`, `feeAmount`, `gasAmount`, `feeBps`, `feeProfileVersion`). A client may ignore `extra`: the signature over `payTo` already covers the terms. Shapes: [`x402-gross-offer.schema.json`](../schemas/x402-gross-offer.schema.json).

## AIFP-2 extensions

AIFP-2 may attach passport, policy, receipt, deployment-pin and fee-profile metadata as versioned extensions. A server MUST ignore unknown optional extensions and MUST reject unknown extensions marked critical.

Under a fee-bearing profile, offers and payment records MUST state provider amount, protocol fee amount, network cost, rate and fee-profile version separately.

## Facilitators

An implementation may use an AiFinPay-operated verifier, a compatible third-party facilitator or a self-hosted verifier. AiFinPay's own is [`AiFinPay-x402-Facilitator`](https://github.com/AiFinPay/AiFinPay-x402-Facilitator) (release candidate). No facilitator may override the wallet's independently trusted network, asset, payee, provider amount, payer total, runtime hash or fee profile.
