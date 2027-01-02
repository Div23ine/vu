/**
 * Public buyer answers and Zura's knowledge base.
 *
 * Keep these answers aligned with the currently published plans and service
 * pages. Do not promise unlisted plans, invented results, response windows or
 * live telemetry. When a detail depends on scope, say so and route the visitor
 * to the team for confirmation.
 */

export interface QaEntry {
  q: string;
  a: string;
  keywords: readonly string[];
  /** Rendered in the home page's Q&A section. */
  home: boolean;
}

export const ZURA_KB: readonly QaEntry[] = [
  {
    q: 'What is included in an engagement?',
    a: 'The work starts with an agreed scope and written authorisation. Depending on the service, the engagement can include manual testing, validated findings with supporting evidence, risk prioritisation, practical remediation guidance and a report. Retesting is included where it is stated on the relevant service page or in your written scope.',
    keywords: ['included', 'include', 'engagement', 'scope', 'deliverable'],
    home: true,
  },
  {
    q: 'What do you need from us to start?',
    a: 'Start with a technical contact, the systems and workflows you want assessed, your objectives and any relevant deadline. Testing only begins after the target scope and written authorisation are agreed. Test credentials are requested only when authenticated testing is in scope.',
    keywords: ['need', 'require', 'access', 'credentials', 'authorisation', 'start'],
    home: true,
  },
  {
    q: 'How long does an assessment take?',
    a: 'Timing depends on the service and the agreed scope. The published service pages give indicative timelines: penetration testing includes scoping followed by fieldwork and reporting; SACCO and fintech compliance assessments are typically two to three weeks depending on evidence availability; a single M-Pesa integration review is typically one to two weeks of fieldwork. The team confirms the schedule before work begins.',
    keywords: ['long', 'timeline', 'weeks', 'days', 'duration', 'take'],
    home: true,
  },
  {
    q: 'What happens after I contact or pay VUNVAULT?',
    a: 'The team reviews your request and discusses the systems, objectives and constraints involved. Before testing begins, both sides agree the scope and rules of engagement in writing. A payment or enquiry does not authorise testing outside that agreed scope.',
    keywords: ['after payment', 'after i pay', 'receipt', 'kickoff', 'next step', 'happens', 'contact'],
    home: true,
  },
  {
    q: 'Which currency are VUNVAULT prices in?',
    a: 'VUNVAULT plan prices are set in USD. If a local-currency equivalent is displayed, check the USD amount and the final amount shown at checkout before confirming payment.',
    keywords: ['currency', 'usd', 'kes', 'gbp', 'eur', 'charged', 'charge', 'shillings'],
    home: true,
  },
  {
    q: 'How do I pay?',
    a: 'VUNVAULT checkout uses Paystack. Follow the payment methods and final amount presented on the hosted checkout page. Do not send payment credentials or secret keys to the VUNVAULT team.',
    keywords: ['pay', 'payment', 'card', 'paystack', 'mpesa', 'checkout', 'bank'],
    home: true,
  },
  {
    q: 'Which security plans are currently available?',
    a: 'The currently published options are SACCO & Fintech Compliance, priced per assessment, and IT / Enterprise Retainer, priced monthly. The scope and included features differ. Review the plan cards and service descriptions, or contact the team to discuss which scope fits your organisation. VUNVAULT does not currently list a Starter plan for sale.',
    keywords: ['plans', 'plan', 'package', 'packages', 'starter', 'retainer', 'sacco', 'fintech'],
    home: true,
  },
  {
    q: 'What does the SACCO & Fintech Compliance assessment cover?',
    a: 'The published plan includes an external and API gateway assessment, regulatory audit mapping, and mobile app and M-Pesa security checks. The detailed compliance service also describes control mapping, technical-control review, Kenya Data Protection Act assessment, an evidence pack and a remediation roadmap. Final scope is agreed for each organisation.',
    keywords: ['sacco', 'fintech', 'compliance', 'cbk', 'sasra', 'regulation', 'audit', 'mpesa'],
    home: true,
  },
  {
    q: 'What does the IT / Enterprise Retainer include?',
    a: 'The published retainer lists continuous attack-surface monitoring and regression testing, a named assessor team, incident triage and quarterly risk reporting. The exact assets, monitoring coverage, escalation arrangements and deliverables are confirmed in the written retainer scope before purchase.',
    keywords: ['retainer', 'enterprise', 'continuous', 'monitoring', 'red team', 'monthly'],
    home: true,
  },
  {
    q: 'Where can I see the prices?',
    a: 'The current plan grid is on the home page and Services page. SACCO & Fintech Compliance is priced per assessment; the IT / Enterprise Retainer is priced per month. Review the scope and billing unit alongside the displayed USD price, and confirm the final amount at checkout.',
    keywords: ['price', 'prices', 'pricing', 'cost', 'how much', 'rates', 'fee', 'fees'],
    home: true,
  },
  {
    q: 'Can VUNVAULT guarantee that my systems will be secure?',
    a: 'No security assessment can prove that every weakness has been found or guarantee that a system will remain secure. VUNVAULT tests the agreed scope, documents validated findings and helps your team prioritise remediation. The report should be understood as evidence from a defined assessment, not a guarantee of zero risk.',
    keywords: ['guarantee', 'secure', 'safe', 'zero risk', 'all vulnerabilities', 'miss', 'complete protection'],
    home: false,
  },
  {
    q: 'How do I create an account?',
    a: 'Use the signup page and follow the email verification steps shown there. If you need help with account access, contact the team through the website rather than sharing verification codes.',
    keywords: ['account', 'signup', 'sign up', 'register', 'password', 'create'],
    home: false,
  },
  {
    q: 'How do I sign in?',
    a: 'Use the login page and follow the email verification steps. If you enrolled an authenticator app, use its code when prompted. Never share a sign-in link or one-time code with anyone.',
    keywords: ['login', 'sign in', 'signin', 'access my account', 'code'],
    home: false,
  },
  {
    q: 'How do I contact the team?',
    a: 'Use the contact form for assessment enquiries, press enquiries or responsible security disclosures. You can also use the direct contact channels listed on the Contact page. The team will confirm availability and response expectations.',
    keywords: ['contact', 'email', 'reach', 'talk', 'human', 'phone', 'address'],
    home: false,
  },
  {
    q: 'What is VUNVAULT?',
    a: 'VUNVAULT is an online cybersecurity company built by a distributed, multidisciplinary team. Its work includes penetration testing, vulnerability assessment, application and API security, payment integration reviews and compliance-related security assessments. A Nairobi operational base is planned for Q1 2027; the company currently operates online.',
    keywords: ['vunvault', 'who are you', 'about', 'company', 'what do you do'],
    home: false,
  },
  {
    q: 'Does VUNVAULT publish research and security updates?',
    a: 'VUNVAULT publishes articles and security commentary through its blog. The blog shows published material; it should not be interpreted as a live vulnerability feed or proof that VUNVAULT is monitoring a visitor’s systems.',
    keywords: ['research', 'advisory', 'advisories', 'blog', 'news', 'newsroom', 'cve', 'zero-day'],
    home: false,
  },
];

/** The entries the home page renders, in list order. */
export const HOME_QA: readonly QaEntry[] = ZURA_KB.filter((entry) => entry.home);
