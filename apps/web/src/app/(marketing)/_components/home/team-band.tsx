import Link from 'next/link';
import { TEAM_MEMBERS } from '../../about/_data/about-data';
import '../../_styles/design-system.css';
import '../../_styles/home.css';

/* Avatars are pre-optimised square crops served statically from
 * `public/images/contributors/`; a plain <img> keeps this a dependency-free
 * server component. The roster, roles and photographs are the untouched
 * identities from the about page's `TEAM_MEMBERS` — the home section shows
 * the same people, unedited. */
/* eslint-disable @next/next/no-img-element */

/**
 * The team — the people on the other end of the engagement.
 *
 * Eight specialists, one roster with the about page (which carries their
 * bios). Names, roles and photographs are identity: they render verbatim.
 * The card links to `/about#contributors` for the full bios.
 */
export function TeamBand() {
  return (
    <section className="gx-section" id="team" aria-labelledby="team-heading">
      <div className="gx-wrap">
        <div className="gx-section-head gx-section-head--split">
          <div>
            <p className="gx-eyebrow" data-index="06">
              The team
            </p>
            <h2 id="team-heading" className="gx-h2">
              Eight specialists. Named, not anonymous.
            </h2>
          </div>
          <p className="gx-body">
            Assessors, analysts and researchers you can look up before you sign. Every engagement
            is delivered by the people listed here — meet them properly on the about page.
          </p>
        </div>

        <ul className="gx-team">
          {TEAM_MEMBERS.map((member) => (
            <li key={member.name} className="gx-team-card">
              <span className="gx-team-photo gx-frame">
                <img src={member.photo} alt={member.name} loading="lazy" />
              </span>
              <span className="gx-team-name">{member.name}</span>
              <span className="gx-team-role">{member.role}</span>
            </li>
          ))}
        </ul>

        <p className="gx-team-more">
          <Link href="/about#contributors" className="gx-link">
            <span className="gx-link-label">Read their bios</span>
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
        </p>
      </div>
    </section>
  );
}
