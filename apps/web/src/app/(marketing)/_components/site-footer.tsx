import Link from 'next/link';
import { FOOTER_COLUMNS, FOOTER_COPYRIGHT, FOOTER_CREDIT, FOOTER_TAGLINE } from './footer-data';
import { openScanner } from './scanner/open-scanner';
import '../_styles/design-system.css';

/**
 * Site footer — the close and the links are one element.
 *
 * Row 1 is the close: the tagline set large beside the primary action, word
 * for word the same `Run a free scan` offered in the header and hero. Row 2
 * is the four link columns; row 3 the legal line, the copyright and the one
 * photography-credit line. The footer sits on the abyss ground, below the
 * last section, with no separate closing band.
 */
export function SiteFooter() {
  return (
    <footer className="gx-footer">
      <div className="gx-wrap">
        <div className="gx-close">
          <div className="gx-enter">
            <p className="gx-eyebrow" style={{ marginBottom: 18 }}>
              Start with the free scan
            </p>
            <h2 className="gx-close-title">{FOOTER_TAGLINE}</h2>
          </div>
          <div className="gx-enter" style={{ '--gx-delay': '90ms' } as React.CSSProperties}>
            <button
              type="button"
              className="gx-btn gx-btn--solid gx-btn--lg"
              data-vv-open-scanner
              onClick={openScanner}
            >
              Run a free scan
            </button>
            <Link
              href="/contact"
              className="gx-link"
              style={{ marginLeft: 22 }}
            >
              <span className="gx-link-label">Talk to the team</span>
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
          </div>
        </div>

        <div className="gx-footer-cols">
          {FOOTER_COLUMNS.map((col) => (
            <div className="gx-footer-col" key={col.title}>
              <h3>{col.title}</h3>
              <ul>
                {col.links.map((link) => (
                  <li key={link.label}>
                    {link.action === 'scanner' ? (
                      <button
                        type="button"
                        data-vv-open-scanner
                        onClick={openScanner}
                      >
                        {link.label}
                      </button>
                    ) : link.href?.startsWith('mailto:') ? (
                      <a href={link.href}>{link.label}</a>
                    ) : (
                      <Link href={link.href ?? '/'}>{link.label}</Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="gx-footer-bottom">
          <span>
            {FOOTER_COPYRIGHT} {FOOTER_CREDIT}
          </span>
          <Link href="/" className="gx-mono" style={{ letterSpacing: '0.18em' }}>
            BACK TO TOP
          </Link>
        </div>
      </div>
    </footer>
  );
}
