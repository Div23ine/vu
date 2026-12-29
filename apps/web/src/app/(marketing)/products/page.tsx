import type { Metadata } from 'next';

export const metadata: Metadata = {
  alternates: { canonical: '/products' },
  description: 'VUNVAULT product catalogue. No products are currently available.',
  title: 'Products',
};

/**
 * The public catalogue is intentionally unavailable until VUNVAULT has
 * products that are ready to be sold and delivered. Keep product records and
 * purchase infrastructure intact for a future launch; do not expose them here.
 */
export default function ProductsPage() {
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
          Our catalogue is currently empty. Products and resources will appear here when they are ready.
          Please check back later.
        </p>
      </div>
    </section>
  );
}
