'use client';

import '../_styles/products.css';

/**
 * Product availability section.
 *
 * The catalogue is intentionally not rendered while VUNVAULT has no
 * products available for purchase. Keep the section and anchor so existing
 * navigation to /products#catalog remains valid.
 */
export function PremiumProducts() {
  return (
    <>
      <span id="catalog" className="anchor-offset" aria-hidden="true" />
      <section
        id="paid-products"
        className="py-14 md:py-20 bg-paper border-t border-neutral-200/80"
        aria-labelledby="products-unavailable-title"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl py-10 text-center">
            <div className="mb-4 flex items-center justify-center gap-2">
              <span className="h-[2px] w-6 bg-cyan-600 rounded-full" />
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-cyan-700">
                Product Catalogue
              </span>
            </div>
            <h2
              id="products-unavailable-title"
              className="text-3xl sm:text-4xl font-bold text-neutral-900 tracking-tight"
            >
              No products available right now
            </h2>
            <p className="mt-4 text-neutral-500 text-sm md:text-base leading-relaxed">
              Our product catalogue is currently empty. Please check back later
              for updates on available VUNVAULT products.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
