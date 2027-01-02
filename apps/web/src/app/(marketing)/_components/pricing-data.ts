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
      'Regulation-aware security assessment for financial institutions, M-Pesa gateways and audit preparation.',
    features: [
      'Full external & API gateway assessment',
      'Central Bank regulatory audit mapping',
      'Mobile app & M-Pesa security check',
    ],
    featured: true,
  },
  {
    code: 'enterprise_retainer',
    name: 'IT / Enterprise Retainer',
    tag: 'Monthly retainer',
    priceUsdCents: 249_900,
    unit: 'month',
    description: 'Ongoing attack-surface monitoring, scheduled testing and board-ready reporting.',
    features: [
      '24/7 attack surface monitoring',
      'Quarterly penetration testing',
      'Dedicated security architect',
    ],
  },
];

export const PLANS_FOOTNOTE =
  'All plans include a named engagement lead, encrypted report delivery and a post-remediation re-test window.';
