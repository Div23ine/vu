import { Github, Linkedin, MapPin, MessageCircle, Twitter } from 'lucide-react';
import { EmailChannel } from './email-channel';
import { VaultMorph } from './vault-morph';
import '../../_styles/design-system.css';
import '../../_styles/home.css';

/**
 * Contact & partnerships — the closing scene.
 *
 * The vault morph drifts behind the channels (illustrative artwork, not live
 * data): the same azure grain field, closing the film the hero opened.
 *
 * Destinations preserved verbatim from the published site: the WhatsApp deep
 * link, the mailto (displayed address `info@vunvault.com`, href
 * `mailto:support@vunvault.com` — exactly as the site has always shown it)
 * and the Nairobi line. Socials are the three profiles the site records:
 * X, GitHub and LinkedIn. Nothing is invented.
 */
const SOCIALS = [
  {
    href: 'https://x.com/vunvault',
    label: 'VUNVAULT on X (Twitter)',
    Icon: Twitter,
  },
  {
    href: 'https://github.com/vunvault',
    label: 'VUNVAULT on GitHub',
    Icon: Github,
  },
  {
    href: 'https://www.linkedin.com/company/vunvault',
    label: 'VUNVAULT on LinkedIn',
    Icon: Linkedin,
  },
] as const;

const CHANNELS = [
  {
    href: 'https://wa.me/254705998032',
    label: 'WhatsApp',
    display: '+254 705 998 032',
    Icon: MessageCircle,
  },
] as const;

export function ContactStrip() {
  return (
    <section
      id="contact"
      className="gx-section gx-section--tight vv-contact-scene"
      aria-labelledby="contact-heading"
    >
      <div className="vv-morph-stage" aria-hidden="true">
        <VaultMorph />
      </div>
      <div className="gx-wrap vv-contact-content">
        <div className="gx-section-head">
          <p className="gx-eyebrow" data-index="09">
            Contact & partnerships
          </p>
          <h2 id="contact-heading" className="gx-h2">
            Reach the team directly.
          </h2>
          <p className="gx-body">
            Discuss an assessment, ask a question or become a partner — a human answers, not a
            queue.
          </p>
        </div>

        <div className="gx-channels">
          {CHANNELS.map(({ href, label, display, Icon }) => (
            <a
              key={label}
              href={href}
              {...(href.startsWith('https://')
                ? { target: '_blank', rel: 'noopener noreferrer' }
                : {})}
              className="gx-card gx-channel gx-card--link"
            >
              <span className="gx-channel-tile" aria-hidden="true">
                <Icon size={19} />
              </span>
              <span>
                <span className="gx-mono">{label.toUpperCase()}</span>
                <span className="gx-channel-value">{display}</span>
              </span>
            </a>
          ))}
          <EmailChannel />
          <div className="gx-card gx-channel">
            <span className="gx-channel-tile" aria-hidden="true">
              <MapPin size={19} />
            </span>
            <span>
              <span className="gx-mono">BASED IN</span>
              <span className="gx-channel-value">
                Nairobi, Kenya — serving clients across Africa and worldwide.
              </span>
            </span>
          </div>
        </div>

        <div className="gx-socials" aria-label="VUNVAULT social profiles">
          {SOCIALS.map(({ href, label, Icon }) => (
            <a
              key={href}
              className="gx-social-link"
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={label}
            >
              <Icon aria-hidden="true" size={17} />
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
