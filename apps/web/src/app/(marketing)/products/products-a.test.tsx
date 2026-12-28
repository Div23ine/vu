// Registers the jest-dom matchers and their Vitest type augmentation.
import '@testing-library/jest-dom/vitest';
import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { vi } from 'vitest';
import { createQueryClient } from '@vunvault/lib';
import ProductsPage from './page';
import { PremiumProducts } from './_components/premium-products';

vi.mock('./_components/free-resources', () => ({
  FreeResources: () => <section id="free-resources" />,
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => '/products',
}));

function renderWithProviders(element: React.ReactElement) {
  const queryClient = createQueryClient();
  return render(element, {
    wrapper: ({ children }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    ),
  });
}

describe('PremiumProducts availability', () => {
  it('shows an empty-catalogue message and no purchasable product cards', () => {
    renderWithProviders(<PremiumProducts />);

    expect(
      screen.getByRole('heading', { name: 'No products available right now' }),
    ).toBeInTheDocument();
    expect(screen.getByText(/product catalogue is currently empty/i)).toBeInTheDocument();
    expect(document.querySelectorAll('article.vv-prod-card')).toHaveLength(0);
    expect(screen.queryByRole('button', { name: /buy now/i })).toBeNull();
    expect(screen.queryByRole('link', { name: /buy now/i })).toBeNull();
    expect(document.getElementById('paid-products')).not.toBeNull();
    expect(document.getElementById('catalog')).not.toBeNull();
  });
});

describe('ProductsPage assembly', () => {
  it('keeps the products hero and free resources while showing an empty catalogue', async () => {
    const realFetch = globalThis.fetch;
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = typeof input === 'string' ? input : String(input);
        if (url.includes('/api/v1/public/tools')) {
          return { ok: true, json: async () => ({ data: [] }) };
        }
        return realFetch(input, init);
      }),
    );
    try {
      renderWithProviders(await ProductsPage());
      expect(
        screen.getByRole('heading', { level: 1, name: 'Security Tooling Built For Operators' }),
      ).toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'Explore Catalog' })).toHaveAttribute(
        'href',
        '#catalog',
      );
      expect(screen.getByRole('link', { name: 'Free Tools' })).toHaveAttribute(
        'href',
        '#free-tools',
      );
      expect(
        screen.getByRole('heading', { name: 'No products available right now' }),
      ).toBeInTheDocument();
      expect(document.querySelectorAll('article.vv-prod-card')).toHaveLength(0);
      expect(document.querySelector('#free-resources')).not.toBeNull();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
