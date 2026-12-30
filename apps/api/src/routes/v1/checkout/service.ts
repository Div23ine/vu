import type {
  CheckoutBody,
  CheckoutResponse,
  DisplayCurrency,
  FxQuote,
  FxQuoteRequest,
  InvoiceStatus,
  PaymentAttemptStatus,
  PaymentChannel,
} from '@vunvault/contracts';
import { HttpError } from '../../../lib/http-error.js';
import { isProviderError } from '../../../providers/error.js';
import type { PaymentProviders } from '../../../billing/providers/index.js';
import type { FxRateSource } from '../../../billing/fx-rates.js';
import { FX_CACHE_TTL_SECONDS } from '../../../billing/fx-rates.js';
import { isDisplayCurrency, usdCentsToLocalMinor } from '../../../billing/money.js';
import {
  isUniqueViolation,
  type CheckoutInvoiceRow,
  type CheckoutRepo,
  type FxQuoteRow,
  type PaymentAttemptRow,
} from './repo.js';

/**
 * FX QUOTE FLOW — the three steps, and why they are in this order.
 *
 *   1. The client asks for a quote for ONE invoice in a display currency
 *      (`POST /billing/fx-quotes` with `{ invoiceId, displayCurrency }`).
 *   2. The server locks a rate for 15 minutes and returns the local amount for
 *      DISPLAY: `rateLocalPerUsd`, `usdCents`, `localMinor`, `expiresAt`.
 *   3. Temporary test branch: Paystack charges the locked NGN `localMinor`; the
 *      invoice and ledger remain USD. Stripe continues charging USD.
 *
 * A quote can never change the charged amount; it can only be consumed once. The
 * amount on the charge is read from the ledger-derived balance at checkout time,
 * which is why a quote taken before a payment lands answers `409 amount_changed`
 * instead of quietly charging the old figure.
 *
 * Nothing in this module posts to the ledger. Only the signature-verified webhook
 * (Task 34) posts the capture entry, even when a provider says `succeeded`
 * synchronously: the provider's word in a response body is not money in the bank.
 */

/** Invoice states that can still be charged. */
export const CHARGEABLE_STATUSES: readonly InvoiceStatus[] = ['pending', 'overdue'];

/** A locked rate is valid for this long, and the rate cache lives just as long. */
export const QUOTE_TTL_SECONDS = FX_CACHE_TTL_SECONDS;

/** Paystack's channel vocabulary differs from ours; the mapping is fixed here. */
export const PAYSTACK_CHANNELS: Partial<Record<PaymentChannel, string[]>> = {
  card: ['card'],
};

export type CheckoutResponseData = CheckoutResponse['data'];

export interface FxServiceDeps {
  repo: CheckoutRepo;
  rates: FxRateSource;
  now?: () => Date;
  /** `FX_QUOTE_TTL_SECONDS`; a locked rate's lifetime. */
  ttlSeconds?: number;
  randomUuid?: () => string;
}

export class FxService {
  private readonly repo: CheckoutRepo;
  private readonly rates: FxRateSource;
  private readonly now: () => Date;
  private readonly ttlSeconds: number;
  private readonly randomUuid: () => string;

  constructor(deps: FxServiceDeps) {
    this.repo = deps.repo;
    this.rates = deps.rates;
    this.now = deps.now ?? (() => new Date());
    this.ttlSeconds = deps.ttlSeconds ?? QUOTE_TTL_SECONDS;
    this.randomUuid = deps.randomUuid ?? (() => crypto.randomUUID());
  }

  /**
   * Lock a display rate against one invoice.
   *
   * `usdCents` on the quote is the outstanding balance at this instant. It is
   * recorded so checkout can prove the amount has not moved since the client was
   * shown a number.
   */
  async quote(orgId: string, body: FxQuoteRequest): Promise<FxQuote> {
    const invoice = await this.invoiceOrRefuse(orgId, body.invoiceId);

    // The contract validates the currency; this check exists so an unsupported
    // code cannot reach the rate feed if the enum is ever widened without the
    // display layer catching up.
    if (!isDisplayCurrency(body.displayCurrency)) {
      throw new HttpError(
        422,
        'unsupported_currency',
        `${body.displayCurrency} cannot be displayed. Choose USD, KES, NGN, GHS or ZAR.`,
      );
    }

    const rate = await this.rates.getRate(body.displayCurrency as DisplayCurrency);
    const lockedAt = this.now();
    const row = await this.repo.insertFxQuote({
      id: this.randomUuid(),
      orgId,
      invoiceId: invoice.id,
      displayCurrency: body.displayCurrency,
      rateLocalPerUsd: rate,
      usdCents: invoice.outstandingUsdCents,
      // Display only. This number is never sent to a provider.
      localMinor: usdCentsToLocalMinor(invoice.outstandingUsdCents, rate),
      lockedAt,
      expiresAt: new Date(lockedAt.getTime() + this.ttlSeconds * 1_000),
    });

    return toFxQuote(row);
  }

  /** Shared with checkout: one rule for what may be charged, in one place. */
  async invoiceOrRefuse(orgId: string, invoiceId: string): Promise<CheckoutInvoiceRow> {
    const invoice = await this.repo.getInvoice(orgId, invoiceId);
    // Scoped by org in the query, so a foreign invoice is indistinguishable from
    // one that does not exist.
    if (invoice === null) throw HttpError.notFound();
    if (!isChargeable(invoice)) throw alreadyPaid();
    return invoice;
  }
}

export interface CheckoutServiceDeps {
  repo: CheckoutRepo;
  payments?: PaymentProviders;
  /** Public web origin used for the hosted Paystack return URL. */
  webOrigin: string;
  now?: () => Date;
  randomUuid?: () => string;
}

export interface CheckoutOutcome {
  /** `replay` when the idempotency key already existed: nothing was created. */
  kind: 'created' | 'replay';
  data: CheckoutResponseData;
  /** Present only for a newly created attempt, for the audit entry. */
  attempt?: PaymentAttemptRow;
  invoice?: CheckoutInvoiceRow;
}

export class CheckoutService {
  private readonly repo: CheckoutRepo;
  private readonly payments: PaymentProviders | undefined;
  private readonly webOrigin: string;
  private readonly now: () => Date;
  private readonly randomUuid: () => string;

  constructor(deps: CheckoutServiceDeps) {
    this.repo = deps.repo;
    this.payments = deps.payments;
    this.webOrigin = deps.webOrigin;
    this.now = deps.now ?? (() => new Date());
    this.randomUuid = deps.randomUuid ?? (() => crypto.randomUUID());
  }

  /**
   * Charge the outstanding balance of one invoice. The amount is server-derived.
   * In this temporary branch only, Paystack uses the quote's NGN minor amount;
   * invoice accounting remains in USD.
   */
  async checkout(
    orgId: string,
    actorId: string | null,
    body: CheckoutBody,
  ): Promise<CheckoutOutcome> {
    // 1. Idempotency first: a replayed key must never create a second attempt, and
    //    must never reach a provider.
    // Serialize this key for the lifetime of the surrounding DB transaction.
    // Without it, concurrent Paystack requests could create separate hosted sessions
    // because Paystack does not accept Stripe-style idempotency headers.
    await this.repo.lockIdempotencyKey(orgId, body.idempotencyKey);
    const existing = await this.repo.findAttemptByIdempotencyKey(orgId, body.idempotencyKey);
    if (existing !== null) {
      return { kind: 'replay', data: toResponseData(existing) };
    }

    // 2. The amount is server-derived, from the ledger's view of the invoice.
    const invoice = await this.invoiceOrRefuse(orgId, body.invoiceId);
    const usdCents = invoice.outstandingUsdCents;

    // 3. A quote is single-use, must still be live, and must match the amount now
    //    outstanding.
    let quote: FxQuoteRow | null = null;
    if (body.fxQuoteId !== undefined) {
      quote = await this.repo.getFxQuote(orgId, body.fxQuoteId);
      if (
        quote === null ||
        quote.invoiceId !== invoice.id ||
        quote.consumedAt !== null ||
        new Date(quote.expiresAt).getTime() <= this.now().getTime()
      ) {
        // One code for "not yours", "already spent" and "too old": the client's
        // remedy is the same either way, and the difference is not ours to leak.
        throw new HttpError(409, 'quote_expired', 'That exchange rate is no longer locked');
      }
      if (quote.usdCents !== usdCents) {
        throw new HttpError(
          409,
          'amount_changed',
          'The amount outstanding changed since this rate was locked',
        );
      }
      // Consumed inside the caller's transaction: if the provider call or the
      // audit append fails, the quote becomes usable again.
      const consumed = await this.repo.consumeFxQuote(quote.id, this.now());
      if (!consumed) {
        throw new HttpError(409, 'quote_expired', 'That exchange rate is no longer locked');
      }
    }

    if (this.payments === undefined) {
      throw new HttpError(503, 'service_unavailable', 'Payment providers are not configured');
    }

    // Paystack's USD rail is card-only. M-Pesa requires KES and Paystack bank
    // transfer is a local-currency rail, so neither can settle this USD invoice.
    if (body.channel !== 'card') {
      throw new HttpError(
        422,
        'channel_unavailable',
        'Only card payments are currently supported for USD settlement',
      );
    }

    // 4. Routing. Non-card channels are refused above before any provider call.
    // This test branch deliberately exercises NGN-only Paystack accounts. Require
    // a fresh, invoice-bound NGN quote so no browser-supplied amount can be charged.
    if (
      body.provider === 'paystack' &&
      (quote === null || quote.displayCurrency !== 'NGN' || quote.localMinor <= 0)
    ) {
      throw new HttpError(
        422,
        'ngn_quote_required',
        'Select NGN and refresh the locked exchange-rate quote before using Paystack.',
      );
    }

    const attemptId = this.randomUuid();
    let routed: RoutedCharge;
    try {
      routed =
        body.provider === 'stripe'
          ? await this.chargeWithStripe(orgId, body, usdCents, attemptId)
          : await this.chargeWithPaystack(orgId, body, usdCents, attemptId, quote!);
    } catch (error) {
      if (isCurrencyRejection(error)) {
        throw new HttpError(
          422,
          'currency_unavailable',
          'Paystack has not enabled USD payments for this merchant account. Contact Paystack to activate USD transactions.',
        );
      }
      if (isChannelRejection(error)) {
        // A channel refusal is distinct from a currency/settlement restriction.
        throw new HttpError(
          422,
          'channel_unavailable',
          `${describeChannel(body.channel)} is not available through ${body.provider} for this account`,
        );
      }
      if (!isProviderError(error)) throw error;
      // A declined charge is still an attempt worth recording; the ledger is not
      // touched, because no money moved.
      routed = { status: 'failed', failureCode: error.code, providerReference: null };
    }

    // 5. The attempt row. `settlement_currency` is written as the literal 'USD' in
    //    the repository's INSERT: there is no parameter that could change it.
    const attempt = await this.insertAttempt(orgId, body, {
      id: attemptId,
      invoiceId: invoice.id,
      fxQuoteId: quote?.id ?? null,
      usdCents,
      actorId,
      routed,
    });

    return {
      kind: 'created',
      data: toResponseData(attempt, routed),
      attempt,
      invoice,
    };
  }

  /** Shared with `FxService`: one rule for what may be charged. */
  private async invoiceOrRefuse(orgId: string, invoiceId: string): Promise<CheckoutInvoiceRow> {
    const invoice = await this.repo.getInvoice(orgId, invoiceId);
    if (invoice === null) throw HttpError.notFound();
    if (!isChargeable(invoice)) throw alreadyPaid();
    return invoice;
  }

  private async insertAttempt(
    orgId: string,
    body: CheckoutBody,
    input: {
      id: string;
      invoiceId: string;
      fxQuoteId: string | null;
      usdCents: number;
      actorId: string | null;
      routed: RoutedCharge;
    },
  ): Promise<PaymentAttemptRow> {
    try {
      return await this.repo.insertPaymentAttempt({
        id: input.id,
        invoiceId: input.invoiceId,
        fxQuoteId: input.fxQuoteId,
        provider: body.provider,
        channel: body.channel,
        providerReference: input.routed.providerReference,
        status: input.routed.status,
        usdCents: input.usdCents,
        idempotencyKey: body.idempotencyKey,
        createdBy: input.actorId,
        failureCode: input.routed.failureCode ?? null,
      });
    } catch (error) {
      // Defensive fallback for a duplicate inserted by a writer that did not
      // acquire the transaction-scoped lock above.
      if (!isUniqueViolation(error)) throw error;
      const winner = await this.repo.findAttemptByIdempotencyKey(orgId, body.idempotencyKey);
      if (winner === null) throw error;
      return winner;
    }
  }

  /** Stripe: an international card charge, confirmed immediately, in USD. */
  private async chargeWithStripe(
    orgId: string,
    body: CheckoutBody,
    usdCents: number,
    attemptId: string,
  ): Promise<RoutedCharge> {
    const stripe = this.requirePayments().stripe;
    if (stripe === undefined) {
      throw new HttpError(503, 'payment_provider_unavailable', 'Stripe is not configured');
    }
    const organization = await this.repo.getOrganization(orgId);
    if (organization === null) {
      throw new HttpError(403, 'no_org', 'This account is not attached to an organisation');
    }

    let customerId = organization.stripeCustomerId;
    if (customerId === null) {
      // Created once per organisation and reused, exactly as the payment-method
      // route does: a second customer would split the org's payment history.
      const created = await stripe.createCustomer({
        email: organization.email,
        name: organization.name,
        metadata: { orgId },
        idempotencyKey: `cust:${body.idempotencyKey}`,
      });
      customerId = created.id;
      await this.repo.setStripeCustomerId(orgId, customerId);
    }

    const paymentMethodId =
      body.providerPaymentMethodToken ??
      (await this.repo.getDefaultPaymentMethodId(orgId, 'stripe'));
    if (paymentMethodId === null || paymentMethodId === '') {
      throw new HttpError(
        422,
        'payment_method_required',
        'Add a payment method before checking out',
      );
    }

    const intent = await stripe.createPaymentIntent({
      amountUsdCents: usdCents,
      customerId,
      paymentMethodId,
      // The client's key, so a retry after a timeout cannot charge twice.
      idempotencyKey: body.idempotencyKey,
      metadata: { invoiceId: body.invoiceId, attemptId },
    });

    return {
      status: stripeStatusToAttemptStatus(intent.status),
      providerReference: intent.id,
      clientSecret: intent.clientSecret ?? undefined,
      failureCode: null,
    };
  }

  /** Paystack NGN card checkout through its hosted payment page (temporary branch). */
  private async chargeWithPaystack(
    orgId: string,
    body: CheckoutBody,
    usdCents: number,
    attemptId: string,
    quote: FxQuoteRow,
  ): Promise<RoutedCharge> {
    const paystack = this.requirePayments().paystack;
    const organization = await this.repo.getOrganization(orgId);
    if (organization === null) {
      throw new HttpError(403, 'no_org', 'This account is not attached to an organisation');
    }
    if (organization.email === '') {
      throw new HttpError(
        422,
        'billing_contact_missing',
        'This organisation has no billing contact email',
      );
    }

    const channels = PAYSTACK_CHANNELS[body.channel];
    if (channels === undefined) {
      throw new HttpError(
        422,
        'channel_unavailable',
        'Only card payments are currently supported for USD settlement',
      );
    }

    const callbackOrigin = this.webOrigin.split(',')[0]?.trim() ?? this.webOrigin;
    const callbackUrl = new URL('/portal/billing', callbackOrigin);
    callbackUrl.searchParams.set('invoice', body.invoiceId);
    callbackUrl.searchParams.set('payment_return', '1');

    const initialized = await paystack.initializeTransaction({
      email: organization.email,
      amountUsdCents: usdCents,
      amountMinor: quote.localMinor,
      currency: 'NGN',
      // The reference is the attempt id, so a webhook can be matched to the row
      // without a lookup table. Quote identity is stored on the attempt.
      reference: attemptId,
      callbackUrl: callbackUrl.toString(),
      channels,
      metadata: { invoiceId: body.invoiceId, channel: body.channel, fxQuoteId: quote.id, invoiceUsdCents: usdCents },
    });

    // A hosted checkout is always "created" until Paystack calls back.
    return {
      status: 'created',
      providerReference: initialized.reference,
      redirectUrl: initialized.authorizationUrl,
      failureCode: null,
    };
  }

  private requirePayments(): PaymentProviders {
    if (this.payments === undefined) {
      throw new HttpError(503, 'service_unavailable', 'Payment providers are not configured');
    }
    return this.payments;
  }
}

interface RoutedCharge {
  status: PaymentAttemptStatus;
  providerReference: string | null;
  clientSecret?: string;
  redirectUrl?: string;
  failureCode?: string | null;
}

/** `succeeded | requires_action | created`, with a decline recorded as `failed`. */
export function stripeStatusToAttemptStatus(status: string): PaymentAttemptStatus {
  if (status === 'succeeded') return 'succeeded';
  if (status === 'requires_action') return 'requires_action';
  if (status === 'canceled') return 'failed';
  return 'created';
}

/**
 * A provider refusal of the channel/currency combination, as opposed to a declined
 * card or an unreachable API. Matched on the provider's own code and message
 * because neither provider documents a stable error class for it.
 */
const CURRENCY_REJECTION =
  /currency.{0,40}(not supported|unsupported|not enabled|does not support)|(?:unsupported|not supported|not enabled).{0,40}currency|does not support currency/i;
const CHANNEL_REJECTION =
  /channel|invalid_channel|payment_method_unsupported|payment method.{0,30}(not available|unsupported)/i;

export function isCurrencyRejection(error: unknown): boolean {
  if (!isProviderError(error)) return false;
  return CURRENCY_REJECTION.test(`${error.code} ${error.message}`);
}

export function isChannelRejection(error: unknown): boolean {
  if (!isProviderError(error) || isCurrencyRejection(error)) return false;
  return CHANNEL_REJECTION.test(`${error.code} ${error.message}`);
}

export function isChargeable(invoice: CheckoutInvoiceRow): boolean {
  const status = invoice.status as InvoiceStatus;
  return CHARGEABLE_STATUSES.includes(status) && invoice.outstandingUsdCents > 0;
}

function alreadyPaid(): HttpError {
  return new HttpError(409, 'already_paid', 'This invoice has nothing outstanding');
}

export function describeChannel(channel: PaymentChannel): string {
  return channel === 'mpesa' ? 'M-Pesa' : channel === 'bank_transfer' ? 'Bank transfer' : 'Card';
}

export function toFxQuote(row: FxQuoteRow): FxQuote {
  return {
    id: row.id,
    invoiceId: row.invoiceId,
    displayCurrency: row.displayCurrency as FxQuote['displayCurrency'],
    // Stays a decimal string end to end so the BigInt conversion is exact.
    rateLocalPerUsd: row.rateLocalPerUsd,
    usdCents: row.usdCents,
    localMinor: row.localMinor,
    lockedAt: row.lockedAt,
    expiresAt: row.expiresAt,
    // Settlement is USD. A quote is a display artefact and cannot change that.
    settlementCurrency: 'USD',
  };
}

/**
 * A replay carries no `clientSecret` or `redirectUrl`: neither is stored, and a
 * Stripe client secret must not be handed out twice. A client that lost the
 * original response retries with a NEW idempotency key.
 */
export function toResponseData(
  row: PaymentAttemptRow,
  routed?: RoutedCharge,
): CheckoutResponseData {
  const data: CheckoutResponseData = {
    paymentAttemptId: row.id,
    status: row.status as CheckoutResponseData['status'],
    usdCents: row.usdCents,
    settlementCurrency: 'USD',
  };
  if (routed?.clientSecret !== undefined) data.clientSecret = routed.clientSecret;
  if (routed?.redirectUrl !== undefined) data.redirectUrl = routed.redirectUrl;
  return data;
}
