import '../_styles/contact.css';

/**
 * Contact hero — eyebrow, headline, the four-reasons lead and the
 * two anchors (`#contact-form` → the form, `#direct-channels` → the side
 * cards). Server component; copy verbatim.
 *
 * Redesign: the page's dark vault moment, with an encrypted-channel motif —
 * a fine diagonal "cipher" texture behind the copy. Copy, anchors and the
 * CTA pair are unchanged; the secondary anchor becomes the dark ghost pill.
 */
export function ContactHero() {
  return (
    <section className="vv-contact-hero" aria-labelledby="contact-hero-heading">
      <div className="vv-contact-hero-bg" aria-hidden="true">
        <div className="vv-contact-cipher" />
        <div className="vv-contact-hero-horizon" />
      </div>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 vv-contact-hero-inner">
        <div className="text-center max-w-3xl mx-auto space-y-6">
          <span className="hero-eyebrow hero-enter" style={{ animationDelay: '0.1s' }}>
            Contact · Press · Disclosure
          </span>
          <h1
            id="contact-hero-heading"
            className="vv-headline hero-enter text-4xl sm:text-5xl md:text-6xl font-extrabold text-white tracking-tight leading-[1.1]"
            style={{ animationDelay: '0.25s' }}
          >
            Let’s secure your perimeter
          </h1>
          <p
            className="hero-enter text-lg sm:text-xl text-slate-400 font-normal max-w-2xl mx-auto leading-relaxed"
            style={{ animationDelay: '0.45s' }}
          >
            Request a penetration test, report a vulnerability, apply for a Journalist / Blogger
            profile, or submit a confidential whistleblower tip — all from one place.
          </p>
          <div
            className="hero-enter flex flex-wrap items-center justify-center gap-3 pt-2"
            style={{ animationDelay: '0.6s' }}
          >
            <a href="#contact-form" className="btn-get-started">
              Start a Request
            </a>
            <a href="#direct-channels" className="vv-ghost-dark">
              <span>Direct channels</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
