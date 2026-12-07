import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import '../../_styles/design-system.css';
import '../../_styles/home.css';

/**
 * The platform — the product shown whole.
 *
 * The client portal is where every engagement is delivered: scans, findings,
 * advisories, licences and billing. The app frame below is an illustrative
 * interface preview built from the portal's information architecture. Its
 * sample findings demonstrate the report layout; they are not presented as a
 * live customer record. The photograph carries the room the platform runs for.
 *
 * Severities use the shared severity tokens from `@vunvault/ui`; the frame is
 * decoration-free where the portal is quiet.
 */
export function PlatformFrame() {
  return (
    <section className="gx-section" id="platform" aria-labelledby="platform-heading">
      <div className="gx-wrap">
        <div className="gx-split">
          <div className="gx-split-copy">
            <p className="gx-eyebrow" data-index="01">
              The platform
            </p>
            <h2 id="platform-heading" className="gx-h2">
              One vault for the whole engagement.
            </h2>
            <p className="gx-body">
              Every engagement is delivered through the VUNVAULT portal: the scan queue, verified
              findings with evidence, security advisories, your licences and the invoices — one
              login, one audit trail, no email archaeology.
            </p>
            <ul className="gx-list">
              <li>Scanner — external scans with a prioritised patch queue.</li>
              <li>Advisories — the zero-day and vendor briefings the team publishes.</li>
              <li>Licences — the licensed toolkit your estate runs on.</li>
              <li>Billing — quotes, invoices and receipts, USD pricing.</li>
            </ul>
            <div className="gx-split-actions">
              <Link href="/products" className="gx-link">
                <span className="gx-link-label">Tour the platform</span>
                <ArrowUpRight size={14} aria-hidden="true" />
              </Link>
              <Link href="/login" className="gx-link gx-link--quiet">
                <span className="gx-link-label">Client login</span>
                <ArrowUpRight size={14} aria-hidden="true" />
              </Link>
            </div>
          </div>

          <figure className="gx-split-visual gx-figure">
            <div className="gx-appframe gx-ticks">
              <div className="gx-appframe-bar">
                <span className="gx-appframe-dot" />
                <span className="gx-appframe-dot" />
                <span className="gx-appframe-dot" />
                <span className="gx-appframe-title">portal.vunvault.com · illustrative preview</span>
              </div>
              <div className="gx-appframe-body">
                <div className="gx-frame-head">
                  <div>
                    <p className="gx-mono">ENGAGEMENT 2026-014 · External & API</p>
                    <h3 className="gx-h3">Scan report — complete</h3>
                  </div>
                  <span className="gx-state-chip gx-state-chip--ok">Re-test scheduled</span>
                </div>
                <table className="gx-findings">
                  <thead>
                    <tr>
                      <th scope="col">Finding</th>
                      <th scope="col">Severity</th>
                      <th scope="col">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>Unpatched Adobe Cold Fusion — deserialization RCE</td>
                      <td>
                        <span className="gx-sev gx-sev--critical">Critical</span>
                      </td>
                      <td className="gx-mono">Reported</td>
                    </tr>
                    <tr>
                      <td>SSL certificate expiring in 12 days</td>
                      <td>
                        <span className="gx-sev gx-sev--high">High</span>
                      </td>
                      <td className="gx-mono">In progress</td>
                    </tr>
                    <tr>
                      <td>Outdated CMS plugin with known exploit</td>
                      <td>
                        <span className="gx-sev gx-sev--medium">Medium</span>
                      </td>
                      <td className="gx-mono">Re-test passed</td>
                    </tr>
                  </tbody>
                </table>
                <div className="gx-frame-foot gx-mono">
                  <span>Manual validation: every finding reproduced</span>
                  <span>Report delivery: encrypted</span>
                </div>
              </div>
            </div>
            <figcaption className="sr-only">
              The VUNVAULT portal showing a completed external scan report.
            </figcaption>
          </figure>
        </div>

        <div className="gx-platform-photo gx-frame gx-frame--zoom">
          <img
            src="https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=1600&q=80&auto=format&fit=crop"
            alt="A dark server corridor — the estate the platform watches"
            loading="lazy"
            referrerPolicy="no-referrer"
          />
        </div>
      </div>
    </section>
  );
}
