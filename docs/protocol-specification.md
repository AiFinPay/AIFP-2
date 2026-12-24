# AIFP-2 Protocol Specification

Status: **Draft 0.1.0**  
Requirement words **MUST**, **MUST NOT**, **SHOULD**, **SHOULD NOT** and **MAY** are normative.

## 1. Roles

- **Resource server:** protects an API, MCP tool, content item or digital action.
- **Payer agent:** evaluates requirements and requests wallet authorization.
- **Wallet/policy engine:** applies limits and signs inside the payer trust boundary.
- **Settlement rail:** blockchain or other approved payment infrastructure.
- **Verifier:** proves that settlement matches the accepted requirement.
- **Receipt issuer:** signs the result used to retry the protected operation.

One implementation may combine resource, verifier and receipt roles, but their security responsibilities remain separate.

## 2. Required identifiers

- `protocol`: `AIFP-2`
- `version`: semantic protocol version
- `payment_id`: globally unique 32-byte identifier
- `resource`: method and canonical resource URI or scope digest
- `network`: CAIP-2 identifier where applicable
- `asset`: canonical asset identifier/address
- `amount_atomic`: unsigned integer string; what the payer pays. Under `0.1` (0% fee) it is also the provider amount
- `pay_to`: destination or settlement profile merchant address
- `expires_at`: RFC 3339 timestamp
- `nonce`: unpredictable replay-prevention value

## 3. Challenge

The resource server MUST return HTTP `402` when payment is required. The response MUST contain at least one accepted payment option. Every option MUST bind the resource, network, asset, atomic amount, payee, expiry and nonce.

The resource server MUST NOT advertise a route that its current verifier cannot validate.

## 4. Authorization

Before signing under the current `0.1` / 0% fee profile, the payer MUST verify:

1. the selected network and chain identifier;
2. the asset contract/mint and decimals from an independent trusted source;
3. the exact `amount_atomic` and payee;
4. route class `AIFP-2` and `fee_bps = 0`;
5. expiry and resource binding;
6. wallet policy, per-payment and cumulative limits;
7. deployment address and runtime/program evidence when a contract route is used.

Because the `0.1` fee is 0%, `amount_atomic` is simultaneously the provider amount and payer total. A fee-bearing profile MUST expose provider amount, protocol fee amount, rate and fee-profile version, and the payer's signature MUST commit to the rate (section 5).

Private keys and recovery phrases MUST NOT leave the wallet boundary.

## 5. Economics

The payer pays the provider-defined price. A protocol fee, when a profile has one, is **deducted from that price** (gross-deducted). It MUST NOT be added to the amount the payer signs. The payer bears the network cost: by sending the transaction itself, or, where a facilitator sends it, as a separate stated amount.

```text
price               = defined by the merchant/provider
protocol_fee_amount = floor(price × fee_bps / 10000)
provider_amount     = price − protocol_fee_amount
payer_total         = price + network_cost_amount
```

All values are integers in the asset's atomic units. The remainder of the division stays with the provider.

### 5.1 Profile `0.1`

The fee is 0 bps and `network_cost_amount` is 0: `amount_atomic = provider_amount = payer_total`. The `0.1` schemas therefore use one `amount_atomic` field plus `fee_bps = 0`. This profile is frozen; its payments keep these terms.

### 5.2 Profile `x402-gross-1`

A fee-bearing profile for the standard x402 v2 `exact` scheme (EIP-3009). It is a new settlement profile, not a change to `0.1`.

1. `fee_bps` is an integer from 0 to 500, set per merchant. A rate is a versioned record with an approver and a start time. A record MUST NOT be edited; a new rate is a new version.
2. The rate is fixed when the offer is made. The offer's `payTo` MUST commit to provider, treasury, rate, network cost and fee-profile identity, so that the payer's signature over `payTo` covers the terms. A new rate therefore means a new `payTo`.
3. A rate change MUST NOT alter an authorized payment. An offer that was already issued stays payable under its own terms until it expires.
4. If `fee_bps > 0` and `protocol_fee_amount` rounds to 0, the offer MUST be refused. A stated rate is never silently waived.
5. The rate comes from the operator's approved records only. A rate or amount supplied by the payer MUST NOT be used.
6. Settlement MUST pay provider and treasury in one transaction. If a third party submits the payer's authorization directly to the token, the funds MUST remain bound to the same split, and anyone MUST be able to trigger it.
7. A merchant without an approved record MUST NOT receive an offer under this profile.
8. The payer refunds the network cost as a fixed `gasAmount` in the payment asset. The offer MUST state it separately from the price and the fee, and `amount` MUST include it. It MUST NOT reduce the provider amount, MUST NOT enter the fee calculation, and MUST NOT differ between payers of one offer. If the real cost turns out higher, the settling party bears the difference.
9. Funds that several direct submissions left at one payment address MAY be split together. The network cost is then taken once, in the provider's favour. The operator's records MUST show the amounts that were really paid out.
10. A payer that signs again for the same request, while its earlier payment for that request is unfinished or was not served, MUST NOT be charged again by an operator that can recognize the request.

Examples with a network cost of 0.002 USDC:

| Price, USDC | Rate | Payer pays | Provider | AiFinPay fee | Network cost |
|---:|---:|---:|---:|---:|---:|
| 1.000000 | 100 bps | 1.002000 | 0.990000 | 0.010000 | 0.002000 |
| 1.000000 | 250 bps | 1.002000 | 0.975000 | 0.025000 | 0.002000 |
| 1.000000 | 500 bps | 1.002000 | 0.950000 | 0.050000 | 0.002000 |
| 0.000500 | 250 bps | 0.002500 | 0.000488 | 0.000012 | 0.002000 |

Earlier drafts required any future AIFP-2 fee to be added on top of the price. That rule was replaced on 2026-12-23, before any fee-bearing AIFP-2 profile was active.

## 6. Settlement

The settlement payload MUST be deterministic for the accepted option. The same `payment_id` MUST NOT be consumed twice. Amount arithmetic MUST use integer atomic units.

For the current EVM splitter profile, the canonical function signatures are:

```solidity
payNative(bytes32 paymentId, address merchant, uint256 grossAmount,
          address ipCreator, uint256 validUntil, string orderId)

payStable(bytes32 paymentId, address token, uint256 grossAmount,
          address merchant, address ipCreator, uint256 validUntil,
          string orderId)
```

The current EVM v1.3 AIFP-2 profile is fixed at `treasuryBps = 0` and `ipCreatorBps = 0`; therefore `grossAmount` equals the provider amount and payer total. ABI tuple/positional ambiguity is forbidden.

Profile `x402-gross-1` uses its own settlement contract, whose payment address and event bind provider amount, protocol fee amount, network cost and rate. Implementations MUST NOT enable a non-zero fee by changing the v1.3 splitter from `0/0`: that would alter payments authorized under `0.1`.

## 7. Verification

For the current `0.1` / 0% profile, the verifier MUST retrieve authoritative settlement data and validate:

- correct network and finality policy;
- successful transaction/program execution;
- expected contract/program and runtime profile;
- payment identifier and no prior consumption;
- exact token/mint, decimals, `amount_atomic` and payee;
- `fee_bps = 0` and route class `AIFP-2`;
- expiry, order/resource binding and event/instruction semantics.

Under `x402-gross-1` the verifier MUST additionally check that the payment address derives from the recorded terms, and that the settled provider amount, protocol fee amount and network cost equal section 5 applied to the paid amount.

A transaction hash supplied by the client is only a lookup key.

## 8. Receipt

A receipt MUST be issued only after successful semantic verification. Under the current `0.1` / 0% profile it MUST bind:

- `payment_id`, transaction reference and finality evidence;
- resource scope and original request digest;
- payer identity or wallet reference when present;
- network, asset, `amount_atomic` and payee;
- issued and expiry times;
- issuer key identifier and signature.

Under `x402-gross-1` the record of a payment MUST additionally bind provider amount, protocol fee amount, network cost, payer total, rate and fee-profile version as separate fields.

The resource server MUST validate signature, issuer, audience, scope, expiry and replay state before granting access.

## 9. Idempotency

Retries with the same idempotency key and identical request digest MUST return the same terminal result. Reuse with different content MUST fail. A post-settlement service failure MUST enter a recoverable reconciliation state rather than charging again.

## 10. Errors

Errors SHOULD use stable codes including:

- `unsupported_network`
- `unsupported_asset`
- `route_not_active`
- `invoice_expired`
- `policy_denied`
- `trusted_pin_mismatch`
- `calldata_mismatch`
- `settlement_not_found`
- `settlement_invalid`
- `payment_replayed`
- `receipt_invalid`
- `confirmation_pending`

## 11. Compatibility

x402 v2 compatibility is specified in [x402-compatibility.md](x402-compatibility.md). AIFP-2 MAY operate without an external facilitator. Compatibility adapters MUST NOT weaken AIFP-2 route pins, provider-preserving economics or verification.

