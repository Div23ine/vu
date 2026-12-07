import Link from 'next/link';
import { ArrowUpRight, ChevronRight } from 'lucide-react';
import { FREE_RESOURCES } from '../../products/_data/free-resources';
import '../../_styles/design-system.css';
import '../../_styles/home.css';

/**
 * The toolbox band — free, community tooling.
 *
 * A terminal panel lists the published shelf (names and formats from the
 * static catalogue) beside the band's copy; the real destination is the
 * products page, where the live API-driven shelf with waitlists and downloads
 * lives. The terminal is a type-led visual — no fake download buttons here,
 * the products page owns the actual actions.
 */
export function ToolsBand() {
  return (
    <section className="gx-section" id="tools" aria-labelledby="tools-heading">
      <div className="gx-wrap">
        <div className="gx-split">
          <div className="gx-split-copy">
            <p className="gx-eyebrow" data-index="05">
              Free tools
            </p>
            <h2 id="tools-heading" className="gx-h2">
              The toolbox is free. The training is free.
            </h2>
            <p className="gx-body">
              The utilities, checklists and feeds our own assessors reach for between engagements,
              published for the community: a CVE tracker CLI, hardening baselines, the SACCO
              compliance checklist and more. Licensed tools and the full shelf live on the
              products page.
            </p>
            <Link href="/products#free-tools" className="gx-link">
              <span className="gx-link-label">Open the tool shelf</span>
              <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
          </div>

          <div className="gx-panel gx-term gx-ticks" role="img" aria-label="Terminal listing the free VUNVAULT tools">
            <p>
              <span className="gx-term-prompt">vv@vault:~$</span> toolbox --list
            </p>
            {FREE_RESOURCES.slice(0, 6).map((tool) => (
              <p key={tool.id} className="gx-term-row">
                <ChevronRight size={12} aria-hidden="true" className="gx-term-caret" />
                <span>{tool.shellName}</span>
                <span className="gx-term-size">{tool.size}</span>
              </p>
            ))}
            <p>
              <span className="gx-term-prompt">vv@vault:~$</span>{' '}
              <span className="gx-term-cursor" aria-hidden="true" />
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
