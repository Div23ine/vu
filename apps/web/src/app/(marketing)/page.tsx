import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, LifeBuoy, Network } from 'lucide-react';
import { AttackSurface } from './_components/home/attack-surface';
import { Contributors } from './_components/home/contributors';
import { ContactStrip } from './_components/home/contact-strip';
import { Hero } from './_components/home/hero';
import { InsightsGrid } from './_components/home/insights-grid';
import { PressMedia } from './_components/home/press-media';
import { Segments } from './_components/home/segments';
import { ZeroDayWidget } from './_components/home/zero-day-widget';
import { CveTicker } from './_components/cve-ticker';
import { ComingSoonBanner } from './_components/coming-soon-banner';
import { PricingPlans } from './_components/pricing-plans';
import { QaSection } from './_components/home/qa-section';
import { ScannerCta } from './_components/scanner/scanner-cta';
import { JsonLd } from '../../lib/json-ld';
import { faqJsonLd } from '../../lib/seo';
import { HOME_QA } from './_components/qa-data';

/**
 * The home route — every section assembled in the design's
 * exact order: hero → `#get-started` anchor → CVE ticker → scanner CTA →
 * attack-surface mapping → insights grid → segments → the Proactive Security
 * Ecosystem band (zero-day widget + the two side cards + the Soft Protection
 * panel) → pricing → press → contributors → contact.
 *
 * Replaces (and its assembly deletes) an earlier iteration's placeholder `src/app/page.tsx`.
 * The ecosystem band's grid is rebuilt from an earlier iteration's section markup (the
 * extraction's `lg:col-span-*` wrappers imply a 12-column grid); the Soft
 * Protection panel ships WITHOUT the design's `soft1.jpg` photograph —
 * "do not add images" is this task's own out-of-scope rule.
 */

export const metadata: Metadata = {
  alternates: { canonical: '/' },
  // `absolute` opts out of the root layout's `%s — VUNVAULT` template, exactly
  // as the spec specifies.
  title: { absolute: 'VUNVAULT — We Find The Cracks Before They Do' },
  description:
    'Advanced vulnerability management through intelligent automation and proactive defense strategies.',
};

export default function HomePage() {
  return (
    <>
      {/* FAQPage graph for the Q&A band below. Emitted only because `QaSection`
          renders the very same `HOME_QA` entries on this page: structured data
          that does not match visible content is a spam signal, which is why this
          line and that component are wired together and not separately. */}
      <JsonLd data={faqJsonLd(HOME_QA)} />
      <ComingSoonBanner />
      <Hero />
      <span id="get-started" className="anchor-offset" aria-hidden="true" />
      <CveTicker />
      <ScannerCta />
      <AttackSurface />
      <InsightsGrid />
      <Segments />

      <section className="vv-band py-16 md:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-14 md:mb-18 space-y-3" data-vv-reveal>
            <div className="vv-eyebrow vv-eyebrow--dark justify-center" data-index="04">
              Proactive Defense
            </div>
            <h2 className="vv-headline text-3xl sm:text-4xl md:text-5xl font-bold text-white tracking-tight">
              Proactive Security Ecosystem
            </h2>
            <p className="text-slate-400 text-base md:text-lg max-w-xl mx-auto leading-relaxed">
              Comprehensive tools designed to map, analyze, and secure your infrastructure
              seamlessly.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 md:gap-8 items-start">
            <div className="lg:col-span-8 space-y-6 md:space-y-8" data-vv-reveal>
              <ZeroDayWidget />
            </div>

            <div className="lg:col-span-4 space-y-6 md:space-y-8">
              <div
                className="vv-panel-dark rounded-3xl p-6 sm:p-8"
                data-vv-reveal
                style={{ '--vv-delay': '120ms' } as React.CSSProperties}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                  <div className="space-y-3 max-w-xl">
                    <div className="w-12 h-12 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-brand-soft shadow-xs">
                      <LifeBuoy size={22} aria-hidden="true" />
                    </div>
                    <h3 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                      Security Advisory
                    </h3>
                    <p className="text-slate-400 text-sm leading-relaxed">
                      Expert guidance tailored to your risk profile. Actionable steps to remediate
                      identified vulnerabilities swiftly.
                    </p>
                  </div>
                  <div className="shrink-0 pt-2 sm:pt-0">
                    <Link
                      href="/contact"
                      className="inline-flex items-center gap-2 text-sm font-semibold text-white hover:text-brand-soft transition-colors group cursor-pointer"
                    >
                      <span>Get advice</span>
                      <ArrowRight
                        size={15}
                        aria-hidden="true"
                        className="transition-transform group-hover:translate-x-0.5"
                      />
                    </Link>
                  </div>
                </div>
              </div>

              <div
                className="vv-panel-dark rounded-3xl p-6 sm:p-8 flex flex-col justify-between min-h-[580px]"
                data-vv-reveal
                style={{ '--vv-delay': '220ms' } as React.CSSProperties}
              >
                <div className="space-y-4">
                  <div className="w-12 h-12 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-brand-soft shadow-xs">
                    <Network size={22} aria-hidden="true" />
                  </div>
                  <h3 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                    Network Mapping
                  </h3>
                  <p className="text-slate-400 text-sm leading-relaxed">
                    Visualize your entire attack surface. Automatically discover exposed assets and
                    unmapped connections.
                  </p>
                </div>
                <div className="my-6 rounded-2xl bg-black/40 p-4 border border-white/10 shadow-inner relative overflow-hidden min-h-[260px] flex items-center justify-center">
                  <div className="absolute inset-0 bg-[radial-gradient(#334155_1px,transparent_1px)] [background-size:16px_16px] opacity-30" />
                  <Network size={56} aria-hidden="true" className="text-neutral-600" />
                  <div className="absolute bottom-2 left-3 right-3 flex items-center justify-between text-[10px] text-neutral-400 bg-neutral-900/90 px-2.5 py-1 rounded border border-neutral-800">
                    <span>
                      Selected Node: <strong className="text-cyan-400">Core-K8s</strong>
                    </span>
                    <span className="text-emerald-400">Auto-Discovered</span>
                  </div>
                </div>
                <div>
                  <Link
                    href="/services"
                    className="inline-flex items-center gap-2 text-sm font-semibold text-white hover:text-brand-soft transition-colors group cursor-pointer"
                  >
                    <span>Explore mapping</span>
                    <ArrowRight
                      size={15}
                      aria-hidden="true"
                      className="transition-transform group-hover:translate-x-0.5"
                    />
                  </Link>
                </div>
              </div>

              <div
                className="vv-photo-feature relative rounded-3xl overflow-hidden shadow-lg group border border-white/10 min-h-[280px] md:min-h-[320px] flex items-end bg-neutral-900"
                data-vv-reveal
                style={{ '--vv-delay': '320ms' } as React.CSSProperties}
              >
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-white/10 to-transparent" />
                <div className="relative z-10 p-6 md:p-8">
                  <h3 className="text-xl sm:text-2xl md:text-3xl font-bold text-white tracking-tight">
                    Soft Protection for Hard Data.
                  </h3>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <PricingPlans />
      {/* "Questions buyers actually ask": the retired /pricing page's buyer FAQ,
          kept above the plan grid it refers to (`#pricing`). Native <details>,
          zero JS. The FAQPage markup at the top of this fragment mirrors it. */}
      <QaSection />
      <PressMedia />
      <Contributors />
      <ContactStrip />
    </>
  );
}
