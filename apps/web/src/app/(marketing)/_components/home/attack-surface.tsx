/**
 * Attack Surface Mapping section — the three-step numbered list
 * under the hero. Server component, static copy (verbatim from the
 * design).
 *
 * Redesign: the stack becomes an editorial split — eyebrow, headline and
 * lead hold the left column while the three steps run down the right as a
 * connected timeline (mono index nodes on a hairline rail, hover lights the
 * node). Text content and heading levels are unchanged; the section and each
 * step carry `data-vv-reveal` with a staggered `--vv-delay`.
 */

const STEPS = [
  {
    number: '01',
    text: 'Domains, subdomains and exposed services are enumerated and scored by exposure.',
  },
  {
    number: '02',
    text: 'Each node is cross-referenced against known CVEs and misconfiguration patterns.',
  },
  {
    number: '03',
    text: 'You receive a prioritized map — not a 40-page PDF nobody reads.',
  },
] as const;

export function AttackSurface() {
  return (
    <section className="py-14 md:py-24 bg-paper">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-16">
          <div className="lg:col-span-5 space-y-6" data-vv-reveal>
            <div className="vv-eyebrow" data-index="01">
              ATTACK SURFACE MAPPING
            </div>
            <div className="space-y-4">
              <h2 className="vv-headline text-3xl sm:text-4xl md:text-5xl font-extrabold text-neutral-900 leading-[1.12]">
                Every login page, API and subdomain is a door. We map them all.
              </h2>
              <p className="text-neutral-500 text-base sm:text-lg leading-relaxed">
                Before a single test runs, we build a live picture of your exposed assets — the same
                view an attacker builds during reconnaissance.
              </p>
            </div>
          </div>

          <div className="lg:col-span-7">
            <ol className="vv-as-timeline">
              {STEPS.map((step, index) => (
                <li
                  key={step.number}
                  className="vv-as-step group"
                  data-vv-reveal
                  style={{ '--vv-delay': `${index * 110}ms` } as React.CSSProperties}
                >
                  <span className="vv-as-node" aria-hidden="true">
                    <span className="vv-as-node-ring" />
                    <span className="vv-as-node-core">{step.number}</span>
                  </span>
                  <p className="vv-as-text">{step.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
