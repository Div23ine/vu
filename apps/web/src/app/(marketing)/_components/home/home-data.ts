/**
 * Public homepage content.
 *
 * Do not publish operational metrics, client counts, detection totals or
 * response-time claims here unless they are backed by a maintained source.
 */

export interface HeroMetric {
  label: string;
  value: string;
}

export interface TickerItem {
  label: string;
  text: string;
}

export const HERO_METRICS: readonly HeroMetric[] = [
  { label: 'Scope', value: 'Agreed before testing' },
  { label: 'Findings', value: 'Evidence-led' },
  { label: 'Reporting', value: 'Clear next steps' },
];

/**
 * These are service focus areas, not live CVE alerts or claims of detected
 * vulnerabilities. Replace with a sourced threat feed only when one exists.
 */
export const TICKER_ITEMS: readonly TickerItem[] = [
  { label: 'WEB APPLICATIONS', text: 'Authentication, access control and application logic' },
  { label: 'API SECURITY', text: 'Authorisation, data exposure and transaction workflows' },
  { label: 'CLOUD & NETWORK', text: 'Exposed services and configuration risks' },
  { label: 'REMEDIATION', text: 'Prioritised findings and verification guidance' },
];
