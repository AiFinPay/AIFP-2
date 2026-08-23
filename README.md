<p align="center">
  <img src="assets/brand/aifp-2-hero-light.jpg" alt="AiFinPay AIFP-2 Agent Payment Protocol" width="900" />
</p>

<h1 align="center">AiFinPay AIFP-2 Protocol</h1>

<p align="center">
  <strong>Programmable, x402-compatible payments for autonomous agents, APIs, MCP tools and digital services.</strong>
</p>

<p align="center">
  <a href="docs/index.md">Documentation</a> ·
  <a href="https://aifinpay.io">Website</a> ·
  <a href="https://github.com/AiFinPay/sdk">SDK &amp; MCP</a> ·
  <a href="https://mcp.aifinpay.io/mcp">MCP endpoint</a>
</p>

---

## What AIFP-2 is

AIFP-2 is AiFinPay's programmable payment-execution protocol for autonomous agents and machine-to-machine commerce. It supports HTTP `402 Payment Required` and an x402 v2 compatibility profile while keeping route policy, wallet authorization, settlement verification and receipts explicit.

```text
request protected resource
→ receive HTTP 402 and accepted payment options
→ choose network and asset under agent policy
→ bind provider amount, fee profile, payee, resource, nonce and expiry
→ sign locally; private keys never leave the wallet boundary
→ settle through the selected route
→ verify authoritative settlement evidence
→ receive a replay-resistant receipt
→ retry the original request with payment proof
```

## Current economics

AIFP-1 and AIFP-2 intentionally use different fee semantics.

| Route | Commercial price | AiFinPay fee | Merchant/provider result |
|---|---:|---:|---:|
| **AIFP-1 monetization** | Published gross action price | **1% of gross** | Merchant receives **99% of gross** |
| **AIFP-2 / x402-compatible execution** | Provider-defined price | **0% currently** | Provider receives **100% of provider-defined price** |

### AIFP-2 fee rule

AIFP-2 is **provider-preserving**. The merchant/provider price is never reduced by the AiFinPay protocol fee.

```text
provider_amount = provider-defined price
protocol_fee_amount = provider_amount × active AIFP-2 fee rate
payer_total = provider_amount + protocol_fee_amount
provider_settlement = provider_amount
```

The active AIFP-2 fee is currently **0% / 0 bps**, so `payer_total = provider_amount` today.

A future non-zero AIFP-2 fee may be introduced only through an explicit **versioned settlement profile**. That fee must be added on top for the payer and must not reduce the provider amount. AIFP-2 must never silently fall back to AIFP-1 gross-deducted economics.

## x402 v2 compatibility

The compatibility profile uses the standard v2 headers:

| Header | Direction | Purpose |
|---|---|---|
| `PAYMENT-REQUIRED` | resource → client | Base64-encoded payment requirements |
| `PAYMENT-SIGNATURE` | client → resource | Base64-encoded signed payment payload |
| `PAYMENT-RESPONSE` | resource → client | Base64-encoded verification/settlement result |

The current EVM profile uses CAIP-2 network identifiers and EIP-3009 `TransferWithAuthorization` where supported. Legacy x402 v1 `X-PAYMENT` headers are not the canonical profile. See [x402 compatibility](docs/x402-compatibility.md).

## Network surfaces

The implementation program spans thirteen network surfaces: nine EVM networks plus Solana, NEAR, Aptos and Casper. Status is tracked per route; the number of network adapters or historical deployments does not imply feature parity or global production activation. See the [network matrix](docs/network-matrix.md) and [deployment evidence rules](docs/deployment-evidence.md).

## Core security invariants

1. The wallet signs locally; APIs never receive a private key or recovery phrase.
2. A client-supplied transaction hash is not sufficient evidence of payment.
3. Network, asset, payee, provider amount, protocol fee amount, payer total, expiry, resource scope and payment identifier are bound before signing.
4. Amounts use integer atomic units with independently verified asset decimals.
5. Duplicate payment identifiers, receipts and settlement consumption fail closed.
6. A route is not advertised as payable unless the active verifier can validate it.
7. Current AIFP-2 economics are `0%` protocol fee and `0%` creator fee; any future non-zero AiFinPay fee must use a versioned provider-preserving fee-on-top profile.
8. AIFP-1 economics must never be substituted for AIFP-2.
9. Deployment addresses and runtime hashes are independently pinned before the wallet signs.

## Current settlement implementation boundary

The current EVM v1.3 splitter profile used for AIFP-2 is fixed at `0/0`. At that profile, the provider receives the entire settlement amount.

A non-zero future AIFP-2 fee requires a new settlement profile/implementation that independently binds:

- `provider_amount`;
- `protocol_fee_amount`;
- `payer_total`;
- fee-profile version.

Changing the current v1.3 splitter from `0/0` to a positive gross split would deduct the fee from the provider and is therefore **not conformant with AIFP-2**.

## Documentation

| Start here | Document |
|---|---|
| Protocol behavior | [Normative specification](docs/protocol-specification.md) |
| System boundaries | [Architecture](docs/architecture.md) |
| HTTP and x402 | [x402 compatibility](docs/x402-compatibility.md) |
| Networks and current status | [Network matrix](docs/network-matrix.md) |
| SDK, MCP and server integration | [Integration guide](docs/integration-guide.md) |
| Threats and required controls | [Security model](docs/security-model.md) |
| Evidence required before activation | [Deployment evidence](docs/deployment-evidence.md) |
| Code ownership and implementation status | [Implementation map](docs/implementation-map.md) |
| Machine-readable API | [OpenAPI 3.1](spec/openapi.yaml) |
| Machine-readable objects | [JSON Schemas](schemas/) |

## Repository and implementation status

This repository is the public protocol, schema and integration contract for AIFP-2. It does not make an unverified deployment production-ready.

Implementation work is split across the AiFinPay SDK/MCP, backend, EVM contracts and non-EVM contract/program repositories. Production activation requires a canonical route to pass contract, SDK, backend, verifier, receipt, ledger/indexer and protected-resource E2E acceptance.

## One system, six protocols

See the complete [AiFinPay protocol-family architecture](docs/protocol-family.md).

| Protocol | Responsibility |
|---|---|
| [AIFP-1](https://github.com/AiFinPay/AIFP-1) | Monetizes AI-agent access to merchant resources |
| **AIFP-2** | Executes programmable agent and machine-to-machine payments |
| [AIFP-3](https://github.com/AiFinPay/AIFP-3) | Portable agent identity, wallet bindings and status |
| [AIFP-4](https://github.com/AiFinPay/AIFP-4) | Connects approved agent instructions to banking and SWIFT rails |
| [AIFP-5](https://github.com/AiFinPay/AIFP-5-Quantum-Safe-Financial-Protocol)¹ | Post-quantum security layer |
| [AIFP-6](https://github.com/AiFinPay/AIFP-6-Agentic-Financial-Governance-Protocol)¹ | Financial governance, limits, approvals and audit |

¹ AIFP-5 and AIFP-6 are currently private repositories; the links resolve for authorized organization members.

## License

Code, examples, schemas and machine-readable artifacts are licensed under Apache License 2.0. Documentation and prose specifications are licensed under CC BY 4.0 unless a file states otherwise. See [LICENSE](LICENSE) and [NOTICE](NOTICE).
