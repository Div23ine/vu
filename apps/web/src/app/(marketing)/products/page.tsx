import type { Metadata } from 'next';
import type { ProductView } from '@vunvault/contracts';
import { ProductPurchaseButton } from './_components/product-purchase-button';

/**
 * Published catalogue entries are fetched from the public store API. Draft and
 * archived products never leave the API's public projection.
 */

export const metadata: Metadata = {
  alternates: { canonical: '/products' },
  description: 'Explore VUNVAULT security products and licensed resources.',
  title: 'Products',
};

async function loadProducts(): Promise<ProductView[]> {
  const configuredOrigin = process.env.NEXT_PUBLIC_API_URL;
  if (!configuredOrigin) return [];
  const apiOrigin = configuredOrigin.replace(/\\/+$/, '');
  try {
    const response = await fetch(`${apiOrigin}/api/v1/products`, {
      next: { revalidate: 300 },
    });
    if (!response.ok) return [];
    const payload = (await response.json()) as { data?: ProductView[] };
    return Array.isArray(payload.data) ? payload.data : [];
  } catch {
    return [];
  }
}

function priceLabel(product: ProductView): string {
  const price = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 2,
  }).format(product.priceUsdCents / 100);
  const unit = product.unitLabel === 'year' ? ' / year' : product.unitLabel === 'pack' ? ' / pack' : ' one-time';
  return price + unit;
}

export default async function ProductsPage() {
  const products = await loadProducts();

  if (products.length === 0) {
    return (
      <section className="min-h-[55vh] flex items-center justify-center px-4 py-20">
        <div className="mx-auto max-w-xl text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-neutral-500">
            VUNVAULT Catalogue
          </p>
          <h1 className="mt-4 text-3xl sm:text-4xl font-bold tracking-tight text-neutral-900">
            No products or resources available
          </h1>
          <p className="mt-4 text-base leading-relaxed text-neutral-500">
            There is nothing available in the catalogue at the moment. Please check back later.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="px-4 py-16 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="mx-auto mb-12 max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-700">VUNVAULT Catalogue</p>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-neutral-950 sm:text-4xl">Security products</h1>
          <p className="mt-4 text-base leading-relaxed text-neutral-600">
            Explore the products currently available from VUNVAULT.
          </p>
        </div>
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {products.map((product) => (
            <article key={product.id} className="flex flex-col rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-cyan-700">{product.category}</p>
              <h2 className="mt-3 text-xl font-bold text-neutral-950">{product.name}</h2>
              <p className="mt-3 flex-1 text-sm leading-6 text-neutral-600">{product.description}</p>
              {product.features.length > 0 ? (
                <ul className="mt-5 space-y-2 text-sm text-neutral-700">
                  {product.features.map((feature) => <li key={feature} className="flex gap-2"><span aria-hidden="true">✓</span><span>{feature}</span></li>)}
                </ul>
              ) : null}
              <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-neutral-100 pt-5">
                <strong className="text-lg font-bold text-neutral-950">{priceLabel(product)}</strong>
                <ProductPurchaseButton productId={product.id} />
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
