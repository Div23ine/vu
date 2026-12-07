/**
 * Footer link sets — second generation.
 *
 * Every label resolves to a published destination: the four service and
 * platform routes, the legal pages, the contact form anchor and the scanner
 * action. The retired placeholder destinations (careers, templates, breach
 * watch) are gone — the footer no longer advertises pages that do not exist;
 * the coming-soon redirect remains available to any stale inbound link.
 * The press office keeps its real mailto.
 */

export interface FooterLink {
  label: string;
  /** Internal route; absent for the scanner action and the mailto. */
  href?: string;
  /** `'scanner'` dispatches the `vunvault:open-scanner` window event. */
  action?: 'scanner';
  /** Absolute destinations (mailto) that must not render as internal links. */
  external?: boolean;
}

export interface FooterColumn {
  title: string;
  links: FooterLink[];
}

const DESTINATIONS: Readonly<Record<string, string>> = {
  // Platform.
  Products: '/products',
  Pricing: '/pricing',
  Academy: '/academy',
  'System status': '/status',
  'Free security scan': '/products#free-tools',
  // Services — the three engagement tracks.
  'Penetration testing': '/services/penetration-testing',
  'SACCO & fintech compliance': '/services/sacco-compliance',
  'M-Pesa API security': '/services/mpesa-api-security',
  'Request a report': '/contact#contact-form',
  // Company.
  'About us': '/about',
  Blog: '/blog',
  Contact: '/contact',
  'Client portal': '/portal',
  'Press office': 'mailto:press@vunvault.com',
  // Legal — published pages.
  'Privacy policy': '/privacy',
  'Terms of service': '/terms',
  'Cookie policy': '/cookie-policy',
  'Responsible disclosure': '/responsible-disclosure',
};

export function footerLink(label: string): FooterLink {
  const href = DESTINATIONS[label];
  if (label === 'Free security scan') return { label, action: 'scanner' };
  if (href === undefined) return { label };
  return href.startsWith('mailto:') ? { label, href, external: true } : { label, href };
}

function column(title: string, labels: readonly string[]): FooterColumn {
  return { title, links: labels.map(footerLink) };
}

/** The single column set — identical on every public page. */
export const FOOTER_COLUMNS: readonly FooterColumn[] = [
  column('Platform', ['Products', 'Pricing', 'Academy', 'Free security scan', 'System status']),
  column('Services', [
    'Penetration testing',
    'SACCO & fintech compliance',
    'M-Pesa API security',
    'Request a report',
  ]),
  column('Company', ['About us', 'Blog', 'Contact', 'Client portal', 'Press office']),
  column('Legal', ['Privacy policy', 'Terms of service', 'Cookie policy', 'Responsible disclosure']),
];

export const FOOTER_COPYRIGHT = '© 2026 VUNVAULT. All rights reserved.';

/** One credit line, one source family — photography licensing note. */
export const FOOTER_CREDIT = 'Photography via Unsplash contributors.';

export const FOOTER_TAGLINE = 'We find the cracks before attackers do.';
