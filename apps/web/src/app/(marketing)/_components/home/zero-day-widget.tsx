'use client';

import { useReveal } from '../../about/_components/about-hero';
import { cn } from '@vunvault/lib';
import { FileCheck2, SearchCheck, ShieldCheck } from 'lucide-react';
import '../../_styles/zero-day-widget.css';

const STEPS = [
  {
    number: '01',
    title: 'Agree the scope',
    description:
      'We define the systems, accounts, environments, testing window and written authorisation before work begins.',
    Icon: SearchCheck,
  },
  {
    number: '02',
    title: 'Test and validate',
    description:
      'Testing follows the agreed scope. Findings are checked and documented with evidence and practical risk context.',
    Icon: ShieldCheck,
  },
  {
    number: '03',
    title: 'Report what matters',
    description:
      'You receive prioritised findings, remediation guidance and the retest arrangements agreed for your engagement.',
    Icon: FileCheck2,
  },
] as const;

/**
 * Public explanation of the engagement workflow. This replaces a mock
 * zero-day dashboard that displayed invented sensor totals, CVE records,
 * operator identity and live-monitoring claims.
 */
export function ZeroDayWidget() {
  return (
    <section className="glass-card rounded-3xl p-6 sm:p-8 border border-neutral-200/90 shadow-sm">
      <div className="max-w-3xl space-y-3">
        <span className="text-xs font-bold uppercase tracking-[0.18em] text-cyan-700">
          How an engagement works
        </span>
        <h3 className="text-2xl sm:text-3xl font-bold text-neutral-900 tracking-tight">
          A clear process. Evidence you can act on.
        </h3>
        <p className="text-neutral-600 text-sm sm:text-base leading-relaxed">
          Security testing should produce decisions and fixes, not impressive-looking dashboards
          with numbers that cannot be traced to a real source.
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4">
        {STEPS.map(({ number, title, description, Icon }) => (
          <article key={number} className="rounded-2xl border border-neutral-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-sm font-bold text-cyan-700">{number}</span>
              <Icon size={21} aria-hidden="true" className="text-neutral-700" />
            </div>
            <h4 className="mt-5 text-lg font-bold text-neutral-900">{title}</h4>
            <p className="mt-2 text-sm leading-relaxed text-neutral-600">{description}</p>
          </article>
        ))}
      </div>
      <p className="mt-5 text-xs text-neutral-500">
        Exact methods, coverage and deliverables depend on the written scope and selected service.
      </p>
    </section>
  );
}
