import '@testing-library/jest-dom/vitest';
import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('./_components/product-purchase-button', () => ({
  ProductPurchaseButton: () => <button type="button">Buy now</button>,
}));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});
import ProductsPage from './page';

describe('ProductsPage', () => {
  it('shows the empty state when the public catalogue has no published products', async () => {
    vi.stubEnv('NEXT_PUBLIC_API_URL', 'https://api.vunvault.test');
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ data: [] }),
      }),
    );

    render(await ProductsPage());

    expect(
      screen.getByRole('heading', { level: 1, name: 'No products or resources available' }),
    ).toBeInTheDocument();
    expect(screen.getByText(/nothing available in the catalogue/i)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /buy now|download/i })).toBeNull();
  });

  it('renders only published products returned by the public catalogue API', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          data: [{
            id: '11111111-1111-4111-8111-111111111111',
            slug: 'reconvault-pro',
            name: 'ReconVault Pro',
            category: 'Recon',
            description: 'Continuous asset discovery and monitoring.',
            features: ['Asset discovery', 'Continuous monitoring'],
            priceUsdCents: 4900,
            unitLabel: 'license',
            settlementCurrency: 'USD',
          }],
        }),
      }),
    );

    render(await ProductsPage());

    expect(screen.getByRole('heading', { level: 1, name: 'Security products' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'ReconVault Pro' })).toBeInTheDocument();
    expect(screen.getByText('$49.00 one-time')).toBeInTheDocument();
  });
});
