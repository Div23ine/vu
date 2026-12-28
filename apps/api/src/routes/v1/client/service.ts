import type { ClientProfile, Industry } from '@vunvault/contracts';
import { HttpError } from '../../../lib/http-error.js';
import { hashSecret } from '../../../lib/secret-hash.js';
import type { ClientProfileRepo, OnboardingRepo } from './repo.js';

/**
 * Client intake: the profile read model and the three-step onboarding submission.
 */

/** Read from `process.env`; the schema for these lives with the intake form. */
export const DEFAULT_TERMS_VERSION = '2026-09';

const HOSTNAME_PATTERN =
  /^(?=.{1,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)(\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i;

// --------------------------------------------------------------- profile

export interface ClientProfileServiceDeps {
  repo: ClientProfileRepo;
}

export class ClientProfileService {
  private readonly repo: ClientProfileRepo;

  constructor(deps: ClientProfileServiceDeps) {
    this.repo = deps.repo;
  }

  async get(userId: string, orgId: string): Promise<ClientProfile> {
    const [person, organization, plan] = await Promise.all([
      this.repo.getPerson(userId),
      this.repo.getOrganization(orgId),
      this.repo.getActivePlan(orgId),
    ]);
    if (organization === null)
      throw new HttpError(403, 'no_org', 'No organisation on this account');

    return {
      id: person.id,
      fullName: person.fullName,
      jobTitle: person.jobTitle,
      email: person.email,
      phone: person.phone,
      clientCode: organization.clientCode,
      company: {
        name: organization.name,
        primaryDomain: organization.primaryDomain,
        industry: organization.industry,
      },
      plan:
        plan === null
          ? null
          : {
              name: plan.name,
              status: plan.status as NonNullable<ClientProfile['plan']>['status'],
            },
      updatedAt: person.updatedAt,
    };
  }

  async update(
    userId: string,
    orgId: string,
    body: {
      fullName: string;
      jobTitle?: string;
      phone?: string;
      company: { name: string; primaryDomain?: string; industry?: Industry };
    },
  ): Promise<ClientProfile> {
    const domain =
      body.company.primaryDomain === undefined
        ? undefined
        : normaliseDomain(body.company.primaryDomain, 'company.primaryDomain');

    await this.repo.updatePerson(userId, {
      fullName: body.fullName,
      jobTitle: body.jobTitle,
      phone: body.phone,
    });
    await this.repo.updateOrganization(orgId, {
      name: body.company.name,
      primaryDomain: domain,
      industry: body.company.industry,
    });
    return this.get(userId, orgId);
  }
}

/**
 * A primary domain is stored as a bare hostname: `https://acmefintech.co.ke/path`
 * and `acmefintech.co.ke` are the same company domain, and one stored form is
 * what every read of the profile can rely on.
 */
export function normaliseDomain(input: string, path: string): string {
  const trimmed = input.trim();
  if (trimmed === '') {
    throw HttpError.badRequest('validation_failed', [{ path: [path], message: 'Enter a domain' }]);
  }

  // A bare hostname.
  if (!trimmed.includes('://')) {
    const hostname = trimmed.replace(/\/.*$/, '');
    if (!HOSTNAME_PATTERN.test(hostname)) {
      throw HttpError.badRequest('validation_failed', [
        { path: [path], message: 'Enter a valid domain, e.g. acmefintech.co.ke' },
      ]);
    }
    return hostname.toLowerCase();
  }

  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    throw HttpError.badRequest('validation_failed', [
      { path: [path], message: 'Enter a valid domain or https URL' },
    ]);
  }
  if (url.protocol !== 'https:') {
    throw HttpError.badRequest('validation_failed', [
      { path: [path], message: 'Use an https URL or a bare domain' },
    ]);
  }
  if (!HOSTNAME_PATTERN.test(url.hostname)) {
    throw HttpError.badRequest('validation_failed', [
      { path: [path], message: 'Enter a valid domain, e.g. acmefintech.co.ke' },
    ]);
  }
  return url.hostname.toLowerCase();
}

// ------------------------------------------------------------- onboarding

export interface OnboardingSubmitInput {
  step1: {
    fullName: string;
    dateOfBirth: string;
    phone?: string;
    email: string;
    emailConfirm: string;
  };
  step2: { career: string; entity: 'individual' | 'company' | 'corporation' };
  step3: {
    recoveryQuestion: string;
    recoveryAnswer: string;
    declarations: { infoAccurate: true; authorisedTesting: true; termsAccepted: true };
  };
}

export interface OnboardingServiceDeps {
  repo: OnboardingRepo;
  /** Test seam: a fixed salt keeps the stored hash reproducible. */
  hash?: (answer: string) => string;
  termsVersion?: string;
  now?: () => Date;
}

export class OnboardingService {
  private readonly repo: OnboardingRepo;
  private readonly hash: (answer: string) => string;
  private readonly termsVersion: string;
  private readonly now: () => Date;

  constructor(deps: OnboardingServiceDeps) {
    this.repo = deps.repo;
    this.hash = deps.hash ?? ((answer: string) => hashSecret(answer));
    this.termsVersion = deps.termsVersion ?? process.env.TERMS_VERSION ?? DEFAULT_TERMS_VERSION;
    this.now = deps.now ?? (() => new Date());
  }

  async status(userId: string) {
    return this.repo.onboardingStatus(userId);
  }

  /**
   * Submits all three steps at once. The email must be the session's own address:
   * onboarding writes to `profiles`, and an address typed here must not be able to
   * diverge from the one Supabase authenticates.
   */
  async submit(
    userId: string,
    sessionEmail: string,
    body: OnboardingSubmitInput,
  ): Promise<{ completed: true; completedAt: string; termsVersion: string }> {
    if (body.step1.email.toLowerCase() !== sessionEmail.toLowerCase()) {
      throw new HttpError(422, 'email_mismatch', 'That is not the email you signed in with');
    }
    assertAtLeast16(body.step1.dateOfBirth, this.now());

    const existing = await this.repo.onboardingStatus(userId);
    if (existing.completed) {
      throw new HttpError(409, 'already_completed', 'Onboarding has already been completed');
    }

    const completedAt = this.now();
    // The answer is stored as a memory-hard hash of the normalised value; the
    // plaintext never reaches the database, a log or an audit entry.
    await this.repo.completeOnboarding({
      userId,
      dateOfBirth: body.step1.dateOfBirth,
      phone: body.step1.phone ?? null,
      career: body.step2.career,
      entity: body.step2.entity,
      accountType: body.step2.entity === 'individual' ? 'individual' : 'company',
      recoveryQuestion: body.step3.recoveryQuestion,
      recoveryAnswerHash: this.hash(body.step3.recoveryAnswer),
      declarations: { ...body.step3.declarations },
      termsVersion: this.termsVersion,
      completedAt,
    });

    return {
      completed: true,
      completedAt: completedAt.toISOString(),
      termsVersion: this.termsVersion,
    };
  }
}

/** Sixteen years, counted in calendar years rather than a fixed number of days. */
export function assertAtLeast16(dateOfBirth: string, now: Date): void {
  const birth = new Date(`${dateOfBirth}T00:00:00.000Z`);
  if (Number.isNaN(birth.getTime())) {
    throw HttpError.badRequest('validation_failed', [
      { path: ['step1', 'dateOfBirth'], message: 'Enter a valid date' },
    ]);
  }
  const cutoff = new Date(Date.UTC(now.getUTCFullYear() - 16, now.getUTCMonth(), now.getUTCDate()));
  if (birth.getTime() > cutoff.getTime()) {
    throw HttpError.badRequest('validation_failed', [
      { path: ['step1', 'dateOfBirth'], message: 'You must be at least 16 years old.' },
    ]);
  }
}
