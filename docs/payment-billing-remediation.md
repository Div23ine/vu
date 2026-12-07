# VU payment and billing audit

**Audit date:** 2026-12-07  
**Repository:** `Div23ine/vu`  
**Baseline:** `main` at `7f4251c1e3bce0d221ba4c45c1bf88b1148afa23`  
**Remediation branch:** `fix/payments-billing-20261207`

## Scope

Source-level investigation of the Paystack and Stripe payment paths, hosted guest checkout, webhook processing, payment-method storage, refunds, invoice ledger posting, and subscription billing. No production credentials, live transactions, database migrations, or deployments were changed.

## Remediated in this branch

1. **Modern Paystack webhook signing.** The webhook endpoint now prefers `Paystack-Signature`, verifies its timestamped HMAC-SHA512 using the separate dashboard `whsec_...` signing secret, enforces a 300-second timestamp tolerance, and compares signatures in constant time. Deprecated `X-Paystack-Signature` remains supported during migration using `PAYSTACK_SECRET_KEY`.
2. **Secret distribution.** Added `PAYSTACK_WEBHOOK_SECRET` to the API secret allow-list, OCI secret-name defaults, generated API Vault map, local environment examples, and deployment/Vault documentation. The API can still boot without it during migration; modern-signature requests will fail closed until it is configured.
3. **Paystack refund retry recovery.** Refund requests now carry a deterministic provider refund reference (8–64 URL-safe characters). If Paystack reports that the reference already exists after a timeout, VU fetches the existing refund and verifies its amount/currency rather than attempting another payout.
4. **Refund accounting.** Admin refund requests no longer post a ledger entry merely because a provider accepted the request. The signed provider completion webhook is now the only path that records the refund. Stripe cumulative refund amounts are converted to deltas; Paystack refund events are deduplicated by their individual refund IDs, allowing multiple partial refunds without double-posting.
5. **Guest checkout fulfilment.** A signed Paystack `charge.success` can now fulfil a matching pending guest order without requiring the customer to return to the browser. The handler checks exact USD amount/currency, uses the pending-to-paid guarded update, records an audit event, and queues the receipt.
6. **Reusable Paystack authorizations.** Billing now accepts only successful USD card transactions belonging to the organisation's billing email and carrying a reusable authorization with valid card details. The Paystack customer code is stored separately from the reusable authorization code.

## Important remaining work / production blockers

### Subscription renewal is not implemented end-to-end

The inspected billing service exposes subscription details and saved payment methods, but the repository does not show a complete recurring renewal workflow: scheduled invoice creation, recurring charge execution, failed-payment retries, dunning, entitlement suspension, or cancellation-at-period-end handling.

Do not represent monthly/annual subscriptions as automatically renewing until this is implemented and tested. A separate design decision is needed for provider-specific recurring charges and explicit customer consent. No automatic charging has been enabled by this remediation.

### Merchant capability confirmation

VU's current payment model charges in USD, including when it displays local-currency equivalents. Confirm with Paystack that the merchant account and intended channels can accept USD before enabling live checkout. In particular, do not assume every local payment channel supports USD settlement.

### Verification still required

- Run the API unit tests, typecheck, lint, and full payment end-to-end suite on the branch.
- Test modern and legacy Paystack signatures in the actual staging environment.
- Test successful, declined, abandoned, delayed, duplicated, and mismatched-amount payments.
- Test a Paystack refund that remains pending, one that completes, a timeout followed by a duplicate-reference response, and multiple partial refunds.
- Test guest checkout when the browser never returns.
- Reconcile provider transactions against VU invoices and the double-entry ledger after every staging scenario.
- Configure `PAYSTACK_WEBHOOK_SECRET` in OCI Vault and regenerate the API secret map before enabling the modern Paystack webhook header.

## Safety status

This branch contains source changes and tests only. It has not been merged, deployed, or used to initiate a live payment or refund. Production readiness is not established until CI and staging verification pass.
