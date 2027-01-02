import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { PlansResponseSchema, FxRatesResponseSchema } from '@vunvault/contracts';
import { env } from '../../../env';
import { CURRENCY_OPTIONS, type CurrencyOption } from '../../../lib/currency';
import { PlansClient } from './plans-client';
import { HOME_QA } from '../_components/qa-data';

export const metadata: Metadata = {
  alternates: { canonical: '/pricing' },
  title: 'Pricing',
  description:
    'Compare VUNVAULT’s current security assessment and monthly retainer plans, with USD settlement and local-currency display equivalents.',
};



/**
 * The retired scan plan's row stays in the `plans` table (past invoices and
 * revenue data reference it), so `/api/v1/plans` still lists it. The storefront
 * no longer sells it — the pricing page shows only the plans a visitor can
 * actually buy.
 */
const RETIRED_PLAN_CODES = new Set(['starter_scan']);

async function loadPlans() {
  try {
    const response = await fetch(`${env.NEXT_PUBLIC_API_URL}/api/v1/plans`, {
      next: { revalidate: 300 },
    });
    if (!response.ok) return null;
    const parsed = PlansResponseSchema.safeParse(await response.json());
    return parsed.success
      ? parsed.data.data.filter((plan) => !RETIRED_PLAN_CODES.has(plan.code))
      : null;
  } catch {
    return null;
  }
}

async function loadRates(): Promise<Record<string, string> | null> {
  try {
    const response = await fetch(`${env.NEXT_PUBLIC_API_URL}/api/v1/fx-rates`, {
      next: { revalidate: 300 },
    });
    if (!response.ok) return null;
    const parsed = FxRatesResponseSchema.safeParse(await response.json());
    return parsed.success ? parsed.data.data.rates : null;
  } catch {
    return null;
  }
}

export default async function PricingPage() {
  const [plans, rates] = await Promise.all([loadPlans(), loadRates()]);
  const head = await headers();
  const cookieCurrency = head
    .get('cookie')
    ?.split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith('vv_currency='))
    ?.slice('vv_currency='.length);
  const country = head.get('x-vv-country');
  const geoDefault: CurrencyOption =
    country === 'KE'
      ? 'KES'
      : country === 'NG'
        ? 'NGN'
        : country === 'GH'
          ? 'GHS'
          : country === 'ZA'
            ? 'ZAR'
            : 'USD';
  const initial: CurrencyOption = CURRENCY_OPTIONS.includes(cookieCurrency as CurrencyOption)
    ? (cookieCurrency as CurrencyOption)
    : geoDefault;

  return (
    <section className="py-14 md:py-20 bg-paper">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <header className="max-w-3xl space-y-4">
          <div className="flex items-center gap-2">
            <span className="h-[2px] w-6 bg-cyan-600 rounded-full" />
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-cyan-700">
              Pricing
            </span>
          </div>
          <h1 className="text-3xl sm:text-4xl md:5xl font-extrabold text-neutral-900 tracking-tight leading-[1.15]">
            Security pricing without a sales call
          </h1>
          <p className="text-neutral-500 text-base sm:text-lg leading-relaxed">
            Compare the current assessment and retainer options. Prices are set in USD, with local-
            currency display equivalents where rates are available. Review the included scope and
            payment methods before confirming at checkout.
          </p>
        </header>

        <div className="mt-10">
          {plans === null ? (
            <p className="text-neutral-500 text-sm">
              The plan catalogue is unreachable right now — email{' '}
              <code className="font-mono">info@vunvault.com</code> and we will quote you directly.
            </p>
          ) : (
            <PlansClient plans={plans} rates={rates} initialCurrency={initial} />
          )}
        </div>

        <section className="mt-16 max-w-3xl" aria-labelledby="pricing-faq">
          <h2 id="pricing-faq" className="text-2xl font-extrabold text-neutral-900">
            Questions buyers actually ask
          </h2>
          <dl className="mt-6 space-y-6">
            {HOME_QA.map((entry) => (
              <div key={entry.q}>
                <dt className="text-sm font-bold text-neutral-900">{entry.q}</dt>
                <dd className="mt-1 text-sm leading-relaxed text-neutral-600">{entry.a}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </section>
  );
}
