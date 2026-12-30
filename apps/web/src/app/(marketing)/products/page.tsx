import type { Metadata } from 'next';
import type { ProductView } from '@vunvault/contracts';
import { ProductCard } from './_components/product-card';
import { ProductPurchaseButton } from './_components/product-purchase-button';

/**
 * Public catalogue. The API returns only published, non-archived products;
 * drafts remain private to the admin product manager.
 */

export const metadata: Metadata = {
  alternates: { canonical: '/products' },
  description: 'Explore VUNVAULT security products and licensed resources.',
  title: 'Products',
};

async function loadProducts(): Promise<ProductView[]> {
  const configuredOrigin = process.env.NEXT_PUBLIC_API_URL;
  if (!configuredOrigin) return [];

  // A trailing slash in the deployment variable must not produce a //api URL.
  const apiOrigin = configuredOrigin.replace(/\/+$/, '');
  try {
    const response = await fetch(`${apiOrigin}/api/v1/products`, {
      next: { revalidate: 60 },
    });
    if (!response.ok) return [];
    const payload = (await response.json()) as { data?: unknown };
    return Array.isArray(payload.data) ? (payload.data as ProductView[]) : [];
  } catch {
    // Keep the public page available during a temporary API outage.
    return [];
  }
}

export default async function ProductsPage() {
  const products = await loadProducts();

  return (
    <section className="px-4 py-16 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="mx-auto mb-12 max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-700">
            VUNVAULT Catalogue
          </p>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-neutral-950 sm:text-4xl">
            Security products
          </h1>
          <p className="mt-4 text-base leading-relaxed text-neutral-600">
            Explore the products currently available from VUNVAULT.
          </p>
        </div>

        {products.length > 0 ? (
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {products.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                action={<ProductPurchaseButton productId={product.id} />}
              />
            ))}
          </div>
        ) : (
          <div className="mx-auto max-w-xl py-12 text-center">
            <h2 className="text-2xl font-bold tracking-tight text-neutral-900">
              No products available right now
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-neutral-500">
              Our catalogue is currently empty. Published products will appear here when they are available.
              Please check back later.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
