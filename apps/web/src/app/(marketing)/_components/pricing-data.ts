import type { UsdCents } from '@vunvault/lib';

/**
 * Plans & Pricing constants.
 *
 * USD only — these amounts equal the seeded `plans` rows in the database and
 * are DISPLAY-ONLY here: the marketing sections never charge. A future
 * `GET /api/v1/plans` may replace this file; until then the codes below are
 * the join key to the seeded rows (`sacco_fintech_compliance`,
 * `enterprise_retainer`). The retired `starter_scan` plan row stays in the
 * database as billing history, but it is no longer sold and no longer listed
 * here.
 */

export interface Plan {
  code: 'sacco_fintech_compliance' | 'enterprise_retainer';
  name: string;
  tag?: string;
  priceUsdCents: UsdCents;
  unit: 'assessment' | 'month';
  description: string;
  features: string[];
  featured?: boolean;
}

export const PLANS: readonly Plan[] = [
  {
    code: 'sacco_fintech_compliance',
    name: 'SACCO & Fintech Compliance',
    tag: 'One-off assessment',
    priceUsdCents: 89_900,
    unit: 'assessment',
    description:
      'Regulation-aware security assessment for SACCOs and fintech organisations.',
    features: [
      'CBK / SASRA control mapping against your live configuration',
      'Kenya DPA 2019 data-protection gap assessment',
      'Evidence pack your auditor can ingest directly',
      'Remediation roadmap with owners and deadlines',
    ],
    featured: true,
  },
  {
    code: 'enterprise_retainer',
    name: 'IT / Enterprise Retainer',
    tag: 'Monthly retainer',
    priceUsdCents: 249_900,
    unit: 'month',
    description: 'Ongoing monitoring, scheduled testing and risk reporting for enterprise environments.',
    features: [
      'Named assessor team with a standing monthly scope',
      'Continuous attack-surface monitoring and regression testing',
      'Incident triage and escalation arrangements agreed in the retainer scope',
      'Quarterly board-ready risk reporting',
    ],
  },
];

export const PLANS_FOOTNOTE =
  'All plans include a named engagement lead, encrypted report delivery and a post-remediation re-test window.';
