'use client';

import Link from 'next/link';
import { MessageCircle } from 'lucide-react';
import '../_styles/about.css';

/**
 * About hero — company identity, real operating model and location plans.
 * The team is distributed today; Nairobi is a planned operational base,
 * not a currently established headquarters.
 */
const COMPANY_FACTS = [
  { value: 'Online', label: 'Distributed operating model' },
  { value: 'Multidisciplinary', label: 'A team with varied skills' },
  { value: 'Q1 2027', label: 'Planned Nairobi operational base' },
  { value: 'Worldwide', label: 'Intended customer reach' },
] as const;

export function AboutHero() {
  return (
    <section className="vv-hero">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 vv-hero-inner">
        <div className="text-center max-w-4xl mx-auto space-y-6">
          <span className="hero-eyebrow">Distributed team · Worldwide ambition</span>
          <h1 className="vv-h1">Different skills. One team. Stronger security.</h1>
          <p className="vv-lead max-w-3xl mx-auto">
            VUNVAULT is an online cybersecurity company built by people who bring different
            technical and operational skills together. Our distributed team works across security
            analysis, vulnerability assessment and penetration testing, research, security
            operations, project coordination and communications.
          </p>
          <p className="vv-body max-w-2xl mx-auto">
            We plan to establish an operational base in Nairobi, Kenya, in the first quarter of
            2027. Until then, our team operates online and collaboratively.
          </p>
          <div className="vv-hero-actions">
            <Link href="/services" className="btn-get-started">
              Explore Our Services
            </Link>
            <Link href="/contact" className="vv-btn-ghost">
              <MessageCircle size={16} aria-hidden="true" />
              <span>Talk to the Team</span>
            </Link>
          </div>
        </div>

        <div className="vv-stat-strip">
          {COMPANY_FACTS.map((fact) => (
            <div key={fact.label} className="vv-stat">
              <span className="vv-stat-value">{fact.value}</span>
              <span className="vv-stat-label">{fact.label}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
