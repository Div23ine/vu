import Link from 'next/link';
import { HOME_QA } from '../qa-data';
import '../../_styles/design-system.css';
import '../../_styles/home.css';

/**
 * Home Q&A — "Questions buyers actually ask".
 *
 * The retired /pricing page lives on here: its buyer FAQ, its per-plan
 * deliverables and timelines, and its billing facts, re-cut as native
 * `<details>` disclosures — zero JS, keyboard- and screen-reader-friendly out
 * of the box. The plan grid with starting rates stays above this section
 * (`PricingPlans`, `#pricing`); the exact charged amount is confirmed at
 * checkout, and every answer that touches money says so. Server component.
 */
export function QaSection() {
  return (
    <section
      id="qa"
      aria-labelledby="qa-heading"
      className="gx-section gx-section--tight"
    >
      <div className="gx-wrap">
        <div className="gx-section-head">
          <p className="gx-eyebrow" data-index="08">
            Q& A
          </p>
          <h2 id="qa-heading" className="gx-h2">
            Questions buyers actually ask
          </h2>
          <p className="gx-body">
            Everything a buyer asks us before signing, answered in plain language. For anything
            else, ask Zura — the assistant in the corner — or the team itself.
          </p>
        </div>

        <div className="gx-qa">
          {HOME_QA.map((entry) => (
            <details key={entry.q} className="gx-qa-item">
              <summary>
                <span>{entry.q}</span>
                <span aria-hidden="true" className="gx-qa-mark">
                  +
                </span>
              </summary>
              <p>{entry.a}</p>
            </details>
          ))}
        </div>

        <p className="gx-mono gx-qa-footnote">
          Prices settle in USD; local-currency figures anywhere on this site are display
          equivalents, and the amount shown at checkout is the amount charged. Ready to buy?{' '}
          <Link href="/pricing" className="gx-qa-link">
            See the plan grid
          </Link>{' '}
          or{' '}
          <Link href="/contact" className="gx-qa-link">
            talk to a human
          </Link>
          .
        </p>
      </div>
    </section>
  );
}
