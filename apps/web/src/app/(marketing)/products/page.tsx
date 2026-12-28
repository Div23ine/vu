import type { Metadata } from 'next';

/**
 * `/products` stays available as a landing route, but does not advertise
 * products or resources until VUNVAULT has something published.
 */

export const metadata: Metadata = {
  alternates: { canonical: '/products' },
  description: 'VUNVAULT product catalogue. No products or resources are currently available.',
  title: 'Products',
};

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
          There is nothing available in the catalogue at the moment. Please check back later.
        </p>
      </div>
    </section>
  );
}
