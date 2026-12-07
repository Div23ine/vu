import Link from 'next/link';
import { Check } from 'lucide-react';
import { cn, formatUsdWhole } from '@vunvault/lib';
import { PLANS, PLANS_FOOTNOTE } from './pricing-data';
import '../../_styles/design-system.css';
import '../../_styles/home.css';

/**
 * Plans & pricing — data-driven from `pricing-data.ts`, reused by the
 * Services page. Server component: nothing here is interactive beyond the
 * links, and the prices are formatted by the same `formatUsdWhole` the
 * billing screens use — never hand-typed strings.
 *
 * The card CTA reads `Compare plans` (verb and object) and lands on the
 * dedicated pricing page. The section keeps its `#pricing` id: the footer,
 * services page and inbound anchors still land exactly where they did.
 */
export function PricingPlans() {
  return (
    <section id="pricing" className="gx-section" aria-labelledby="pricing-heading">
      <div className="gx-wrap">
        <div className="gx-section-head gx-section-head--split">
          <div>
            <p className="gx-eyebrow" data-index="07">
              Plans & pricing
            </p>
            <h2 id="pricing-heading" className="gx-h2">
              Priced to start, not to surprise.
            </h2>
          </div>
          <p className="gx-body">
            Every plan includes a named engagement lead, encrypted report delivery and a
            post-remediation re-test window. The exact charged amount is confirmed at checkout.
          </p>
        </div>

        <div className="gx-track-grid">
          {PLANS.map((plan) => (
            <article
              key={plan.code}
              className={cn('gx-card gx-plan', plan.featured === true && 'gx-plan--featured')}
            >
              {plan.tag !== undefined ? (
                <span className={cn('gx-tag', plan.featured === true && 'gx-tag--accent')}>
                  {plan.tag}
                </span>
              ) : null}
              <h3 className="gx-h3">{plan.name}</h3>
              <p className="gx-plan-price">
                <span className="gx-plan-amount">{formatUsdWhole(plan.priceUsdCents)}</span>
                <span className="gx-plan-period">/ {plan.unit}</span>
              </p>
              <p className="gx-body">{plan.description}</p>
              <ul className="gx-list gx-list--tight">
                {plan.features.map((feature) => (
                  <li key={feature}>
                    <Check size={14} aria-hidden="true" className="gx-list-check" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
              <Link href="/pricing" className="gx-link gx-plan-cta">
                <span className="gx-link-label">Compare plans</span>
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                  <path
                    d="M2 8h11M9 3.5 13.5 8 9 12.5"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </Link>
            </article>
          ))}
        </div>

        <p className="gx-mono gx-plans-footnote">{PLANS_FOOTNOTE}</p>
      </div>
    </section>
  );
}
