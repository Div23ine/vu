import type { FastifyPluginAsync } from 'fastify';
import fp from 'fastify-plugin';
import type { SecretProvider } from '../../lib/secrets/provider.js';
import { StripeClient } from './stripe.js';
import { PaystackClient } from './paystack.js';

/**
 * Payment providers.
 *
 * Clients are constructed here from secrets, so no route or service ever touches
 * a provider key. Paystack is required; Stripe is an optional secondary provider.
 * Tests inject `providers` instead and stub `fetch`.
 */

export interface PaymentProviders {
  /** Stripe is optional; Paystack is the platform's active provider. */
  stripe?: StripeClient;
  paystack: PaystackClient;
}

export interface PaymentsPluginOptions {
  /** Test seam: inject clients instead of building them from secrets. */
  providers?: PaymentProviders;
  secrets?: SecretProvider;
}

const paymentsPlugin: FastifyPluginAsync<PaymentsPluginOptions> = async (app, options) => {
  if (options.providers !== undefined) {
    app.decorate('payments', options.providers);
    return;
  }

  const secrets = options.secrets ?? app.secrets;
  // Paystack is required. Stripe is an optional secondary provider, so a missing
  // Stripe account or webhook secret must never prevent the API from starting.
  const [stripeKey, paystackKey, paystackWebhookSecret] = await Promise.all([
    secrets.get('STRIPE_SECRET_KEY').catch(() => undefined),
    secrets.get('PAYSTACK_SECRET_KEY'),
    // Optional during migration from the deprecated X-Paystack-Signature header.
    secrets.get('PAYSTACK_WEBHOOK_SECRET').catch(() => undefined),
  ]);
  const stripeWebhookSecret =
    stripeKey === undefined
      ? undefined
      : await secrets.get('STRIPE_WEBHOOK_SECRET').catch(() => undefined);

  app.decorate('payments', {
    stripe:
      stripeKey === undefined
        ? undefined
        : new StripeClient({ secretKey: stripeKey, webhookSecret: stripeWebhookSecret }),
    paystack: new PaystackClient({
      secretKey: paystackKey,
      webhookSecret: paystackWebhookSecret,
    }),
  });
};

export default fp(paymentsPlugin, { name: 'payments', dependencies: ['secrets'] });
