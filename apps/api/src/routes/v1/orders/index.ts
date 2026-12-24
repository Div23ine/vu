import type { FastifyPluginAsync, FastifyReply, FastifyRequest } from 'fastify';
import fp from 'fastify-plugin';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import {
  CreateOrderBodySchema,
  CreateOrderResponseSchema,
  FxRatesResponseSchema,
  NEXT_STEPS_AFTER_PAYMENT,
  OrderStatusResponseSchema,
  PlansResponseSchema,
  PUBLIC_FX_CURRENCIES,
  VerifyOrderBodySchema,
  type OrderSummary,
} from '@vunvault/contracts';
import { AUDITED } from '../../../audit/audited.js';
import { asExecutor, type SqlExecutor } from '../../../audit/repo.js';
import { HttpFxRateSource, type FxCache, type FxRateSource } from '../../../billing/fx-rates.js';
import type { PaystackClient } from '../../../billing/providers/paystack.js';
import { resolveFxConfig } from '../../../config/env.js';
import { HttpError } from '../../../lib/http-error.js';
import type { Tx } from '../../../plugins/db.js';
import { SqlOrdersRepo, type OrdersRepo } from './repo.js';
import { OrdersService } from './service.js';

/**
 * Guest checkout: public plan catalogue, display rates, order creation,
 * server-side verification and order status.
 *
 * The card never touches VUNVAULT: creation returns Paystack's hosted
 * checkout URL, and money is believed only after `verifyTransaction` (or a
 * signature-valid webhook) confirms status, currency and the exact USD
 * amount against the stored order.
 */

export interface OrdersRoutesOptions {
  /** Test seams. */
  repo?: OrdersRepo;
  paystack?: PaystackClient;
  rates?: FxRateSource;
  sendEmail?: (input: { to: string; subject: string; text: string; html: string }) => Promise<void>;
  now?: () => Date;
}

function toSummary(row: {
  reference: string;
  plan_code: string;
  status: 'pending' | 'paid' | 'failed' | 'expired';
  usd_cents: number;
  display_currency: string;
  rate_local_per_usd: string | null;
  display_minor: number | null;
  paid_at: string | null;
  created_at: string;
}): OrderSummary {
  return {
    reference: row.reference,
    planCode: row.plan_code,
    status: row.status,
    usdCents: row.usd_cents,
    display:
      row.rate_local_per_usd === null || row.display_minor === null
        ? null
        : {
            currency: row.display_currency as OrderSummary['display'] extends null
              ? never
              : NonNullable<OrderSummary['display']>['currency'],
            rateLocalPerUsd: row.rate_local_per_usd,
            localMinor: row.display_minor,
          },
    paidAt: row.paid_at === null ? null : new Date(row.paid_at).toISOString(),
    createdAt: new Date(row.created_at).toISOString(),
  };
}

const ordersRoutes: FastifyPluginAsync<OrdersRoutesOptions> = async (fastify, options) => {
  const app = fastify.withTypeProvider<ZodTypeProvider>();

  function repoFor(executor?: SqlExecutor): OrdersRepo {
    if (options.repo !== undefined) return options.repo;
    if (executor === undefined && !app.hasDecorator('db')) {
      throw new HttpError(503, 'service_unavailable', 'Orders are not available right now');
    }
    return new SqlOrdersRepo(executor ?? app.db);
  }

  let rates: FxRateSource | undefined;
  function rateSource(): FxRateSource {
    if (options.rates !== undefined) return options.rates;
    if (rates === undefined) {
      const fx = resolveFxConfig(app.env);
      rates = new HttpFxRateSource({
        url: fx.url,
        ttlSeconds: fx.ttlSeconds,
        cache: app.hasDecorator('redis') ? (app.redis as unknown as FxCache) : undefined,
        log: app.log,
      });
    }
    return rates;
  }

  function paystack(): PaystackClient {
    if (options.paystack !== undefined) return options.paystack;
    if (!app.hasDecorator('payments')) {
      throw new HttpError(503, 'payment_provider_unavailable', 'Payments are not configured');
    }
    return (app.payments as { paystack: PaystackClient }).paystack;
  }

  function serviceFor(executor?: SqlExecutor): OrdersService {
    return new OrdersService({
      repo: repoFor(executor),
      paystack: paystack(),
      fx: rateSource(),
      now: options.now,
      webOrigin: app.env.WEB_ORIGIN,
    });
  }

  interface ReceiptMessage {
    to: string;
    subject: string;
    text: string;
    html: string;
  }
  function receiptMessage(email: string, summary: OrderSummary): ReceiptMessage {
    const dollars = (summary.usdCents / 100).toFixed(2);
    return {
      to: email,
      subject: `VUNVAULT receipt — order ${summary.reference}`,
      text: [
        `Payment received: USD ${dollars} for plan ${summary.planCode}.`,
        `Reference: ${summary.reference}`,
        '',
        'What happens next:',
        ...NEXT_STEPS_AFTER_PAYMENT.map((step) => ` - ${step}`),
        '',
        'Questions about this payment? accounts@vunvault.com.',
      ].join('\n'),
      html: `<p>Payment received: <strong>USD ${dollars}</strong> for plan <strong>${summary.planCode}</strong> (reference <code>${summary.reference}</code>).</p><p>What happens next:</p><ul>${NEXT_STEPS_AFTER_PAYMENT.map((step) => `<li>${step}</li>`).join('')}</ul>`,
    };
  }
  async function sendReceipt(email: string, summary: OrderSummary): Promise<void> {
    const message = receiptMessage(email, summary);
    if (options.sendEmail !== undefined) {
      await options.sendEmail(message);
      return;
    }
    if (!app.hasDecorator('email')) return;
    const mailer = app as unknown as { email: { send: (input: ReceiptMessage) => Promise<void> } };
    await mailer.email.send(message);
  }

  // ------------------------------------------------------------------ plans
  app.get('/plans', {
    schema: { response: { 200: PlansResponseSchema } },
    handler: async (_request, reply) => {
      const plans = await repoFor().listActivePlans();
      return reply.status(200).send({
        data: plans.map((plan) => ({
          code: plan.code,
          name: plan.name,
          description: plan.description,
          unit: plan.unit,
          usdCents: plan.monthly_usd_cents,
        })),
      });
    },
  });

  // --------------------------------------------------------------- fx rates
  app.get('/fx-rates', {
    schema: { response: { 200: FxRatesResponseSchema } },
    handler: async (_request, reply) => {
      const currencies = PUBLIC_FX_CURRENCIES.filter((currency) => currency !== 'USD');
      const ratesOut: Record<string, string> = { USD: '1.00000000' };
      for (const currency of currencies) {
        try {
          ratesOut[currency] = await rateSource().getRate(currency);
        } catch {
          ratesOut[currency] = '0.00000000';
        }
      }
      return reply
        .status(200)
        .send({ data: { rates: ratesOut, fetchedAt: new Date().toISOString() } });
    },
  });

  // ------------------------------------------------------------ create order
  // Commit the pending order and its audit record before calling Paystack.
  // Paystack can emit charge.success immediately after initialization; that
  // webhook must see the committed guest_orders row on its first attempt.
  const createOrderHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    const body = CreateOrderBodySchema.parse(request.body);
    const order = await app.withTx(async (tx: Tx) => {
      const executor = asExecutor(tx);
      const pending = await serviceFor(executor).createPendingOrder(body);
      await app.audit.append(executor, {
        eventType: 'PAYMENT_ATTEMPT_CREATED',
        actor: { id: null, label: 'external' },
        subject: pending.reference,
        message: `Guest order ${pending.reference} created for plan ${pending.plan_code} at ${pending.usd_cents} USD cents`,
        details: {
          planCode: pending.plan_code,
          usdCents: pending.usd_cents,
          displayCurrency: pending.display_currency,
        },
        ip: request.clientIp === '' ? request.ip : request.clientIp,
      });
      return pending;
    });

    let created;
    try {
      // This call intentionally uses the pool-backed repository, not the
      // transaction executor above. The pending row is already committed.
      created = await serviceFor().initializeCheckout(order);
    } catch (error) {
      // Record provider initialization failures separately, after the failed
      // status update has committed. Do not roll back the original order.
      try {
        await app.withTx(async (tx: Tx) => {
          const executor = asExecutor(tx);
          const failed = await repoFor(executor).findGuestOrder(order.reference);
          if (failed?.status === 'failed') {
            await app.audit.append(executor, {
              eventType: 'PAYMENT_FAILED',
              actor: { id: null, label: 'external' },
              subject: order.reference,
              message: `Guest order ${order.reference} checkout initialization failed`,
              details: { provider: 'paystack', planCode: order.plan_code },
              ip: request.clientIp === '' ? request.ip : request.clientIp,
            });
          }
        });
      } catch (auditError) {
        app.log.error(
          { err: auditError, requestId: request.id, reference: order.reference },
          'could not audit Paystack checkout initialization failure',
        );
      }
      throw error;
    }

    reply.status(201);
    return CreateOrderResponseSchema.parse({
      data: {
        ...toSummary(created.order),
        authorizationUrl: created.authorizationUrl,
      },
    });
  };
  (createOrderHandler as unknown as Record<symbol, boolean>)[AUDITED] = true;

  app.post('/orders', {
    config: { rateLimitPolicy: 'public_form' },
    schema: {
      body: CreateOrderBodySchema,
      response: { 201: CreateOrderResponseSchema },
    },
    handler: createOrderHandler,
  });
  // ------------------------------------------------------------ verify order
  /**
   * Conditionally audited (same pattern as checkout): the audit entry is
   * appended by hand only when the state actually flips, so a replayed
   * verify writes nothing to the chain.
   */
  const verifyHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    const body = VerifyOrderBodySchema.parse(request.body);
    const result = await serviceFor().verifyOrder(body.reference, async (reference, paidAt) =>
      app.withTx(async (tx: Tx) => {
        const executor = asExecutor(tx);
        const order = await repoFor(executor).findGuestOrder(reference);
        if (order === null) {
          throw new HttpError(404, 'order_not_found', `No order with reference ${reference}`);
        }
        const transitioned = await repoFor(executor).fulfillGuestOrder(reference, paidAt);
        if (transitioned) {
          await app.audit.append(executor, {
            eventType: 'PAYMENT_CAPTURED',
            actor: { id: null, label: 'external' },
            subject: reference,
            message: `Guest order ${reference} verified success for ${order.usd_cents} USD cents`,
            details: { planCode: order.plan_code, source: 'verify' },
            ip: request.clientIp === '' ? request.ip : request.clientIp,
          });
        }
        return transitioned;
      }),
    );
    if (result.transitioned) {
      await sendReceipt(result.order.email, toSummary(result.order)).catch(() => undefined);
    }
    return reply
      .status(200)
      .send(OrderStatusResponseSchema.parse({ data: toSummary(result.order) }));
  };
  (verifyHandler as unknown as Record<symbol, boolean>)[AUDITED] = true;

  app.post('/orders/verify', {
    config: { rateLimitPolicy: 'sensitive' },
    schema: {
      body: VerifyOrderBodySchema,
      response: { 200: OrderStatusResponseSchema },
    },
    handler: verifyHandler,
  });

  // ----------------------------------------------------------- order status
  app.get('/orders/:reference', {
    config: { rateLimitPolicy: 'public_form' },
    schema: {
      response: { 200: OrderStatusResponseSchema },
    },
    handler: async (request, reply) => {
      const { reference } = request.params as { reference: string };
      const order = await repoFor().findGuestOrder(reference);
      if (order === null) {
        throw new HttpError(404, 'order_not_found', `No order with reference ${reference}`);
      }
      return reply.status(200).send(OrderStatusResponseSchema.parse({ data: toSummary(order) }));
    },
  });
};

export default fp(ordersRoutes, { name: 'orders-routes' });
