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

The provider's x402 price is the **provider amount** and is preserved in full for the provider.

```text
provider_amount = provider-defined x402 price
protocol_fee_amount = provider_amount × active AIFP-2 fee rate
payer_total = provider_amount + protocol_fee_amount
```

The current AIFP-2 fee is **0%**, so payer total currently equals the provider amount.

If AiFinPay later enables a non-zero AIFP-2 protocol fee, it MUST be introduced through a versioned AIFP-2 settlement profile and added on top of the provider amount. The provider amount MUST NOT be reduced and AIFP-1 gross-deducted economics MUST NOT be reused.

## AIFP-2 extensions

AIFP-2 may attach passport, policy, receipt, deployment-pin and fee-profile metadata as versioned extensions. A server MUST ignore unknown optional extensions and MUST reject unknown extensions marked critical.

For a fee-bearing future profile, payment requirements and receipts MUST bind the provider amount, protocol fee amount, payer total and fee-profile version separately.

## Facilitators

An implementation may use an AiFinPay-operated verifier, a compatible third-party facilitator or a self-hosted verifier. No facilitator may override the wallet's independently trusted network, asset, payee, provider amount, payer total, runtime hash or fee profile.
