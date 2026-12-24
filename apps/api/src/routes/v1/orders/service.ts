import { randomUUID } from 'node:crypto';
import type { DisplayCurrency } from '@vunvault/contracts';
import { HttpError } from '../../../lib/http-error.js';
import { isProviderError } from '../../../providers/error.js';
import type { PaystackClient, PaystackTransaction } from '../../../billing/providers/paystack.js';
import type { FxRateSource } from '../../../billing/fx-rates.js';
import type { GuestOrderRow, OrdersRepo, PlanRow } from './repo.js';

/**
 * Guest checkout service.
 *
 * Money rules, in order of importance: settlement is USD cents from the
 * `plans` table (never from the client); the display currency is a locked
 * conversion snapshot taken at order creation; and a Paystack transaction is
 * trusted only after `verifyTransaction` confirms status, currency and the
 * exact amount against the stored order. The client-side callback is a
 * rumour; the verify call and the signed webhook are the facts.
 */

export interface OrderDependencies {
  repo: OrdersRepo;
  paystack: PaystackClient;
  fx?: FxRateSource;
  now?: () => Date;
  /** `${WEB_ORIGIN}` — Paystack returns the buyer here after the attempt. */
  webOrigin: string;
}

export interface CreatedOrder {
  reference: string;
  authorizationUrl: string;
  order: GuestOrderRow;
}

export interface VerifiedOrder {
  order: GuestOrderRow;
  /** True only for the call that flipped pending -> paid (sends the receipt). */
  transitioned: boolean;
}

function minorUnits(usdCents: number, rateLocalPerUsd: string, currency: string): number {
  // KES/GBP/EUR/NGN/GHS/ZAR all settle in 1/100 units locally, like USD.
  void currency;
  const major = (usdCents / 100) * Number(rateLocalPerUsd);
  return Math.round(major * 100);
}

export class OrdersService {
  private readonly deps: OrderDependencies;
  private readonly now: () => Date;

  constructor(deps: OrderDependencies) {
    this.deps = deps;
    this.now = deps.now ?? (() => new Date());
  }

  async plans(): Promise<PlanRow[]> {
    return this.deps.repo.listActivePlans();
  }

  /**
   * Create and persist the pending order. The caller must commit this write
   * before contacting Paystack so a fast charge webhook can always find it.
   */
  async prepareOrder(input: {
    planCode: string;
    email: string;
    displayCurrency?: DisplayCurrency;
  }): Promise<{ reference: string; order: GuestOrderRow }> {
    const plan = (await this.deps.repo.listActivePlans()).find(
      (candidate) => candidate.code === input.planCode,
    );
    if (plan === undefined) {
      throw new HttpError(404, 'plan_not_found', `No active plan named ${input.planCode}`);
    }

    const currency = input.displayCurrency ?? 'USD';
    let rateLocalPerUsd: string | null = null;
    if (currency !== 'USD' && this.deps.fx !== undefined) {
      try {
        rateLocalPerUsd = await this.deps.fx.getRate(currency);
      } catch {
        rateLocalPerUsd = null;
      }
    }
    const displayMinor =
      rateLocalPerUsd === null
        ? null
        : minorUnits(plan.monthly_usd_cents, rateLocalPerUsd, currency);

    const reference = `vv-${randomUUID().replace(/-/g, '')}`;
    await this.deps.repo.createGuestOrder({
      reference,
      planCode: plan.code,
      email: input.email,
      usdCents: plan.monthly_usd_cents,
      displayCurrency: rateLocalPerUsd === null ? 'USD' : currency,
      rateLocalPerUsd,
      displayMinor,
    });

    const order = await this.deps.repo.findGuestOrder(reference);
    if (order === null) throw new HttpError(500, 'order_missing', 'Order row vanished');
    return { reference, order };
  }

  /**
   * Initialize Paystack only after prepareOrder's database transaction commits.
   * Provider latency must never hold the order/audit transaction open.
   */
  async initializeCheckout(reference: string): Promise<{ authorizationUrl: string }> {
    const order = await this.deps.repo.findGuestOrder(reference);
    if (order === null) throw new HttpError(404, 'order_not_found', `No order with reference ${reference}`);

    let initialized: Awaited<ReturnType<PaystackClient['initializeTransaction']>>;
    try {
      initialized = await this.deps.paystack.initializeTransaction({
        email: order.email,
        amountUsdCents: order.usd_cents,
        reference,
        metadata: { plan_code: order.plan_code, display_currency: order.display_currency },
      });
    } catch (error) {
      // A timeout, network failure, rate limit or provider 5xx is ambiguous:
      // Paystack may have created the transaction even though this API did not
      // receive its response. Keep the order pending so a later signed webhook
      // can still fulfil it. Only a definitive non-retryable provider rejection
      // is safe to mark failed.
      if (isProviderError(error) && !error.retryable) {
        await this.deps.repo.failGuestOrder(reference, 'Paystack checkout initialization was rejected');
      }
      throw new HttpError(
        502,
        'payment_provider_unavailable',
        'Paystack could not initialize this checkout',
      );
    }

    if (initialized.reference !== reference) {
      await this.deps.repo.failGuestOrder(reference, 'Paystack returned a different transaction reference');
      throw new HttpError(
        502,
        'payment_reference_mismatch',
        'Paystack returned an unexpected transaction reference',
      );
    }

    return { authorizationUrl: initialized.authorizationUrl };
  }

  /** Convenience orchestration for service consumers; HTTP routes use the
   * two phases separately so the audit/order transaction commits before Paystack. */
  async createOrder(input: {
    planCode: string;
    email: string;
    displayCurrency?: DisplayCurrency;
  }): Promise<CreatedOrder> {
    const pending = await this.prepareOrder(input);
    const checkout = await this.initializeCheckout(pending.reference);
    return { ...pending, authorizationUrl: checkout.authorizationUrl };
  }

  /**
   * Server-side verification. Every number comes back from Paystack and is
   * compared with the stored order — a forged or replayed reference fails
   * closed.
   */
  async verifyOrder(reference: string): Promise<VerifiedOrder> {
    const order = await this.deps.repo.findGuestOrder(reference);
    if (order === null) {
      throw new HttpError(404, 'order_not_found', `No order with reference ${reference}`);
    }
    if (order.status === 'paid') return { order, transitioned: false };

    let txn: PaystackTransaction;
    try {
      txn = await this.deps.paystack.verifyTransaction(reference);
    } catch {
      throw new HttpError(
        502,
        'payment_provider_unavailable',
        'Paystack could not be reached to verify this payment',
      );
    }

    const problems: string[] = [];
    if (txn.reference !== reference) problems.push(`reference ${txn.reference} vs expected ${reference}`);
    if (txn.status !== 'success') problems.push(`status ${txn.status}`);
    if (txn.currency.toUpperCase() !== 'USD') problems.push(`currency ${txn.currency}`);
    if (txn.amount !== order.usd_cents) {
      problems.push(`amount ${txn.amount} vs expected ${order.usd_cents}`);
    }
    if (problems.length > 0) {
      await this.deps.repo.failGuestOrder(reference, problems.join('; '));
      throw new HttpError(
        409,
        'payment_verification_failed',
        `Paystack verification rejected this reference: ${problems.join(', ')}`,
      );
    }

    const transitioned = await this.deps.repo.fulfillGuestOrder(reference, this.now());
    // A signed webhook may have fulfilled the order while Paystack verification
    // was in flight. Read the persisted state even when this request did not win
    // the pending -> paid transition, so the callback never returns stale status.
    const fresh = await this.deps.repo.findGuestOrder(reference);
    return { order: fresh ?? order, transitioned };
  }

  /** Webhook path: fulfil without re-calling Paystack (signature already proved it). */
  async fulfillFromWebhook(reference: string, reportedAmount: number, reportedCurrency: string) {
    const order = await this.deps.repo.findGuestOrder(reference);
    if (order === null) return null;
    if (reportedCurrency.toUpperCase() !== 'USD' || reportedAmount !== order.usd_cents) {
      await this.deps.repo.failGuestOrder(
        reference,
        `webhook reported ${reportedAmount} ${reportedCurrency} vs ${order.usd_cents} USD`,
      );
      return { order, transitioned: false, rejected: true as const };
    }
    const transitioned = await this.deps.repo.fulfillGuestOrder(reference, this.now());
    return { order, transitioned, rejected: false as const };
  }
}
