// Registers the jest-dom matchers and their Vitest type augmentation.
import '@testing-library/jest-dom/vitest';
import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import PricingPage from './page';
import { PlansClient } from './plans-client';

/**
 * Pricing page tests — the catalogue and rates come from the API (stubbed
 * fetch), the currency island renders USD-first with honest equivalents, and
 * the FAQ answers the four buyer questions. The API stub still lists the
 * retired `starter_scan` plan (its row stays in the `plans` table as billing
 * history), because the page must hide it from buyers on its own.
 */

const STARTER = {
  code: 'starter_scan',
  name: 'Starter Assessment',
  description: null,
  unit: 'scan',
  usdCents: 29900,
};
const SACCO = {
  code: 'sacco_fintech_compliance',
  name: 'Compliance Assessment',
  description: null,
  unit: 'assessment',
  usdCents: 89900,
};
const ENTERPRISE = {
  code: 'enterprise_retainer',
  name: 'Enterprise Retainer',
  description: null,
  unit: 'month',
  usdCents: 299900,
};

const PLANS = { data: [STARTER, SACCO, ENTERPRISE] };
/** What the page passes on to the client island: the purchasable plans only. */
const PURCHASABLE = { data: [SACCO, ENTERPRISE] };
const RATES = {
  data: {
    rates: { USD: '1.00000000', KES: '129.00000000' },
    fetchedAt: '2026-10-18T00:00:00.000Z',
  },
};

function headersWith(cookie: string | null) {
  return {
    get: (name: string) => (name === 'cookie' ? cookie : null),
  };
}

vi.mock('next/headers', () => ({
  headers: async () => (globalThis as Record<string, unknown>).__vvHeaders,
}));

beforeEach(() => {
  (globalThis as Record<string, unknown>).__vvHeaders = headersWith(null);
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL) => {
      const url = typeof input === 'string' ? input : String(input);
      if (url.includes('/api/v1/plans')) return { ok: true, json: async () => PLANS };
      if (url.includes('/api/v1/fx-rates')) return { ok: true, json: async () => RATES };
      return { ok: false };
    }),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('PricingPage', () => {
  it('renders the two purchasable tiers, the FAQ and a single h1', async () => {
    render(await PricingPage());
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('heading', { name: 'Compliance Assessment' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Enterprise Retainer' })).toBeInTheDocument();
    expect(screen.getByText('Questions buyers actually ask')).toBeInTheDocument();
    expect(screen.getByText(/What happens after payment/)).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /Book|Start the Retainer/ })).toHaveLength(2);
  });

  it('hides the retired scan plan even though the API still lists it', async () => {
    render(await PricingPage());
    expect(screen.queryByRole('heading', { name: 'Starter Assessment' })).toBeNull();
    expect(screen.queryByText('Coming soon')).toBeNull();
    expect(screen.queryByRole('link', { name: 'Book the Starter Assessment' })).toBeNull();
    // The two remaining plans still link to checkout exactly as before.
    expect(screen.getByRole('link', { name: 'Book the Compliance Assessment' })).toHaveAttribute(
      'href',
      '/checkout?plan=sacco_fintech_compliance',
    );
    expect(screen.getByRole('link', { name: 'Start the Retainer Conversation' })).toHaveAttribute(
      'href',
      '/checkout?plan=enterprise_retainer',
    );
  });

  it('shows USD-only with an honest note when rates are unreachable', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = typeof input === 'string' ? input : String(input);
        if (url.includes('/api/v1/plans')) return { ok: true, json: async () => PLANS };
        return { ok: false };
      }),
    );
    render(await PricingPage());
    expect(screen.getByText(/Live equivalents are temporarily unavailable/)).toBeInTheDocument();
  });

  it('honours the vv_currency cookie for the initial display currency', async () => {
    (globalThis as Record<string, unknown>).__vvHeaders = headersWith(
      'vv_currency=KES; vv_consent=2',
    );
    render(await PricingPage());
    // 899 USD * 129 = 115,971 KES major units, rendered by Intl
    expect(screen.getAllByText(/115,971/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/≈ \$899 USD — the amount charged/).length).toBeGreaterThan(0);
  });
});

describe('PlansClient toggle', () => {
  it('persists the chosen currency in the vv_currency cookie', () => {
    render(<PlansClient plans={PURCHASABLE.data} rates={RATES.data.rates} initialCurrency="USD" />);
    // KES is one of the public FX currencies and carries a rate in the stub.
    screen.getByRole('button', { name: 'KES' }).click();
    expect(document.cookie).toContain('vv_currency=KES');
  });
});
