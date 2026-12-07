import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import '../../_styles/design-system.css';
import '../../_styles/home.css';

/**
 * Engagement tracks — the three services, shown as the work they are.
 *
 * Each track links to its published service page; the copy is cut from those
 * pages' own claims, never inflated. Photographs are chosen for the trade:
 * a terminal for offensive work, a financial facade for compliance, a
 * payment in the hand for M-Pesa. Every linked card lifts and its photograph
 * zooms — the motion layer's own rules.
 */

const TRACKS = [
  {
    href: '/services/penetration-testing',
    tag: 'Track 01 · Offensive',
    title: 'Penetration testing',
    body: 'Web, API, network and mobile — real attack paths reproduced and validated, each with the remediation that closes it.',
    photo: 'https://images.unsplash.com/photo-1555949963-aa79dcee981c?w=1600&q=80&auto=format&fit=crop',
    alt: 'Source code on a dark screen during an assessment',
  },
  {
    href: '/services/sacco-compliance',
    tag: 'Track 02 · Regulated',
    title: 'SACCO & fintech compliance',
    body: 'Regulation-aware assessments mapped to Central Bank of Kenya and Data Protection Act obligations, ready for your next audit.',
    photo: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=1600&q=80&auto=format&fit=crop',
    alt: 'Glass financial towers against the sky',
  },
  {
    href: '/services/mpesa-api-security',
    tag: 'Track 03 · Payments',
    title: 'M-Pesa API security',
    body: 'Gateway, callback and mobile-app testing for platforms that move money — where an unvalidated callback becomes someone else’s balance.',
    photo: 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=1600&q=80&auto=format&fit=crop',
    alt: 'A contactless payment made with a phone in the hand',
  },
] as const;

export function Tracks() {
  return (
    <section className="gx-section" id="tracks" aria-labelledby="tracks-heading">
      <div className="gx-wrap">
        <div className="gx-section-head">
          <p className="gx-eyebrow" data-index="02">
            Engagement tracks
          </p>
          <h2 id="tracks-heading" className="gx-h2">
            Three ways in. One standard of proof.
          </h2>
        </div>

        <div className="gx-track-grid">
          {TRACKS.map((track) => (
            <Link key={track.href} href={track.href} className="gx-card gx-track gx-card--link">
              <span className="gx-track-photo gx-frame">
                <img src={track.photo} alt={track.alt} loading="lazy" referrerPolicy="no-referrer" />
              </span>
              <span className="gx-track-body">
                <span className="gx-tag">{track.tag}</span>
                <span className="gx-h3">{track.title}</span>
                <span className="gx-body">{track.body}</span>
                <span className="gx-link">
                  <span className="gx-link-label">Read the track</span>
                  <ArrowUpRight size={14} aria-hidden="true" />
                </span>
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
