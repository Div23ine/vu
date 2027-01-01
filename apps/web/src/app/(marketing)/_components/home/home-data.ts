/**
 * Home-page constants.
 *
 * Keep homepage capability labels descriptive rather than publishing
 * operational metrics until a verified public stats source exists.
 */

export interface HeroMetric {
  label: string;
  value: string;
}

export interface TickerItem {
  cve: string;
  text: string;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
}

export const HERO_CAPABILITIES: readonly HeroMetric[] = [
  { label: 'APPLICATION SECURITY', value: 'Web & mobile' },
  { label: 'API SECURITY', value: 'Access & workflows' },
  { label: 'INFRASTRUCTURE', value: 'Cloud & networks' },
];

// TODO(backend-contract): public stats endpoint
export const TICKER_ITEMS: readonly TickerItem[] = [
  {
    cve: 'CVE-2025-18820',
    text: '– SQL injection in unsanitized search parameter',
    severity: 'MEDIUM',
  },
  {
    cve: 'CVE-2026-9122',
    text: '– Critical Remote Code Execution in API Ingress',
    severity: 'CRITICAL',
  },
  {
    cve: 'CVE-2026-4401',
    text: '– Directory Traversal in Unauthenticated RMM Agent',
    severity: 'HIGH',
  },
  {
    cve: 'CVE-2026-1104',
    text: '– Zero-Day Memory Exfiltration Attempt Intercepted',
    severity: 'HIGH',
  },
];
