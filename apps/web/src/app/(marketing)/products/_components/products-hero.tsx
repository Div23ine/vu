import Link from 'next/link';
import { Terminal } from 'lucide-react';
import '../_styles/products.css';

/**
 * Products hero — the platform page head.
 *
 * The four-stat "glass strip" is gone: its figures (tools shipped, active
 * operators) were display fixtures, and the rebuild does not repeat numbers
 * the pages below do not earn. The hero states what the page sells and hands
 * the visitor the two real destinations: the licensed catalogue and the free
 * tool shelf.
 */
export function ProductsHero() {
  return (
    <section className="gx-page-hero" aria-labelledby="products-hero-heading">
      <div className="gx-hero-ground gx-hero-ground--quiet" aria-hidden="true" />
      <div className="gx-wrap gx-page-hero-inner">
        <div className="gx-page-hero-copy">
          <span className="hero-eyebrow hero-enter">The platform · Products</span>
          <h1
            id="products-hero-heading"
            className="gx-h1 gx-page-hero-title hero-enter"
            style={{ animationDelay: '0.12s' } as React.CSSProperties}
          >
            One platform. <span className="gx-accent">Every engagement.</span>
          </h1>
          <p
            className="gx-lead hero-enter"
            style={{ animationDelay: '0.28s' } as React.CSSProperties}
          >
            The client portal carries scans, findings, advisories, licences and billing. Around it:
            a licensed toolkit for operators and a free shelf for the community — built by the team
            that runs the assessments.
          </p>
          <div
            className="gx-hero-actions hero-enter"
            style={{ animationDelay: '0.4s' } as React.CSSProperties}
          >
            <Link href="/products#catalog" className="gx-btn gx-btn--solid gx-btn--lg">
              See licensed tools
            </Link>
            <Link href="/products#free-tools" className="gx-btn gx-btn--ghost gx-btn--lg">
              <Terminal size={16} aria-hidden="true" />
              Open the free shelf
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
