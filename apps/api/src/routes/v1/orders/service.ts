import { randomUUID } from 'node:crypto';
import type { DisplayCurrency } from '@vunvault/contracts';
import { HttpError } from '../../../lib/http-error.js';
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

  async createPendingOrder(input: {
    planCode: string;
    email: string;
    displayCurrency?: DisplayCurrency;
  }): Promise<GuestOrderRow> {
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
    return order;
  }

  /** Call only after createPendingOrder has committed its transaction. */
  async initializeCheckout(order: GuestOrderRow): Promise<CreatedOrder> {
    let initialized: Awaited<ReturnType<PaystackClient['initializeTransaction']>>;
    try {
      initialized = await this.deps.paystack.initializeTransaction({
        email: order.email,
        amountUsdCents: order.usd_cents,
        reference: order.reference,
        callbackUrl: `${this.deps.webOrigin.replace(/\/+$/, '')}/checkout/callback`,
        metadata: { plan_code: order.plan_code, display_currency: order.display_currency },
      });
    } catch {
      // A timeout or network failure is ambiguous: Paystack may have created
      // the transaction even though this API never received its response.
      // Keep the order pending so a later signed webhook or verification can
      // still fulfil it. Never turn an uncertain provider outcome into a
      // terminal failure.
      throw new HttpError(
        502,
        'payment_provider_unavailable',
        'Paystack could not confirm checkout initialization. Keep this reference and check its payment status before retrying.',
      );
    }

    if (initialized.reference !== order.reference) {
      await this.deps.repo.failGuestOrder(order.reference, 'Paystack returned a different transaction reference');
      throw new HttpError(
        502,
        'payment_reference_mismatch',
        'Paystack returned an unexpected transaction reference',
      );
    }

    return { reference: order.reference, authorizationUrl: initialized.authorizationUrl, order };
  }

  /** Convenience composition for callers that do not need an explicit transaction boundary. */
  async createOrder(input: {
    planCode: string;
    email: string;
    displayCurrency?: DisplayCurrency;
  }): Promise<CreatedOrder> {
    const order = await this.createPendingOrder(input);
    return this.initializeCheckout(order);
  }
  /**
   * Server-side verification. Every number comes back from Paystack and is
   * compared with the stored order — a forged or replayed reference fails
   * closed.
   */
  async verifyOrder(
    reference: string,
    fulfill: (reference: string, paidAt: Date) => Promise<boolean> = (orderReference, paidAt) =>
      this.deps.repo.fulfillGuestOrder(orderReference, paidAt),
  ): Promise<VerifiedOrder> {
    const order = await this.deps.repo.findGuestOrder(reference);
    if (order === null) {
      throw new HttpError(404, 'order_not_found', `No order with reference ${reference}`);
    }
    if (order.status === 'paid') return { order, transitioned: false };

    let txn: PaystackTransaction;
    try {
      // The provider call happens before any caller-owned database transaction.
      txn = await this.deps.paystack.verifyTransaction(reference);
    } catch {
      throw new HttpError(
        502,
        'payment_provider_unavailable',
        'Paystack could not be reached to verify this payment',
      );
    }

    // A signed webhook may have completed the order while verification was in
    // flight. Never let a stale browser response undo or misreport that capture.
    const latest = await this.deps.repo.findGuestOrder(reference);
    if (latest === null) {
      throw new HttpError(404, 'order_not_found', `No order with reference ${reference}`);
    }
    if (latest.status === 'paid') return { order: latest, transitioned: false };

    const problems: string[] = [];
    if (txn.reference !== reference) problems.push(`reference ${txn.reference} vs expected ${reference}`);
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

    if (txn.status !== 'success') {
      // Only provider-confirmed terminal states fail an order. Pending, ongoing,
      // and unfamiliar future statuses remain pending and can be checked again.
      if (['failed', 'abandoned', 'reversed'].includes(txn.status.toLowerCase())) {
        await this.deps.repo.failGuestOrder(reference, `status ${txn.status}`);
        throw new HttpError(
          409,
          'payment_verification_failed',
          `Paystack reports this payment as ${txn.status}`,
        );
      }
      const fresh = await this.deps.repo.findGuestOrder(reference);
      return { order: fresh ?? latest, transitioned: false };
    }

    const transitioned = await fulfill(reference, this.now());
    // Read the persisted state even when a webhook or another verifier won the
    // pending -> paid transition, so the callback never returns stale status.
    const fresh = await this.deps.repo.findGuestOrder(reference);
    return { order: fresh ?? latest, transitioned };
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
