'use client';

import { FileCheck2, ListChecks, ShieldCheck, Target } from 'lucide-react';
import { cn } from '@vunvault/lib';
import { useReveal } from './about-hero';
import '../_styles/about.css';

const DELIVERABLES = [
  {
    title: 'Agreed scope',
    description:
      'The assets, environments, test boundaries and exclusions are documented before testing starts.',
    Icon: Target,
  },
  {
    title: 'Validated findings',
    description:
      'Issues are described with supporting evidence and enough context for the client to understand the risk.',
    Icon: ShieldCheck,
  },
  {
    title: 'Prioritised actions',
    description:
      'Findings are organised by risk and accompanied by practical remediation recommendations.',
    Icon: ListChecks,
  },
  {
    title: 'Retest status',
    description:
      'Where a retest is included in the agreed engagement, the report records what was rechecked and its outcome.',
    Icon: FileCheck2,
  },
] as const;

/**
 * This section describes the reporting approach rather than displaying
 * fabricated sensor counts, client estate totals or simulated live alerts.
 */
export function AboutTelemetry() {
  const reveal = useReveal<HTMLDivElement>();

  return (
    <section className="vv-section" id="telemetry">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="max-w-3xl space-y-4">
          <span className="vv-eyebrow">What the work produces</span>
          <h2 className="vv-h2">Evidence, context and a practical next step.</h2>
          <p className="vv-body max-w-2xl">
            A security report should help your team decide what to fix, why it matters and how
            progress will be checked. The exact deliverables are confirmed in the engagement scope.
          </p>
        </div>

        <div ref={reveal.ref} className={cn('grid grid-cols-1 sm:grid-cols-2 gap-4', reveal.className)}>
          {DELIVERABLES.map(({ title, description, Icon }) => (
            <article key={title} className="rounded-2xl border border-neutral-200 bg-white p-6">
              <Icon size={22} aria-hidden="true" className="text-cyan-700" />
              <h3 className="mt-4 text-lg font-bold text-neutral-900">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-neutral-600">{description}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
