import { describe, expect, it } from 'vitest';
import type { Industry } from '@vunvault/contracts';
import { HttpError } from '../../../lib/http-error.js';
import { verifySecret } from '../../../lib/secret-hash.js';
import type { ClientProfileRepo, CompleteOnboardingInput, OnboardingRepo } from './repo.js';
import {
  ClientProfileService,
  DEFAULT_TERMS_VERSION,
  OnboardingService,
  assertAtLeast16,
  normaliseDomain,
} from './service.js';

const USER_ID = 'a1000000-0000-4000-8000-000000000001';
const ORG_ID = 'a1000000-0000-4000-8000-0000000000aa';
const NOW = new Date('2026-09-24T12:00:00.000Z');

// --------------------------------------------------------------------- fakes

class FakeClientRepo implements ClientProfileRepo, OnboardingRepo {
  person = {
    id: USER_ID,
    fullName: 'Wanjiru Kamau',
    jobTitle: 'CTO',
    email: 'w.kamau@acmefintech.co.ke',
    phone: '+254712345678',
    accountType: null,
    updatedAt: '2026-09-01T09:00:00.000Z',
  };
  organization: {
    id: string;
    name: string;
    clientCode: string;
    primaryDomain: string | null;
    industry: Industry | null;
  } | null = {
    id: ORG_ID,
    name: 'Acme Fintech',
    clientCode: 'VV-CL-48210',
    primaryDomain: 'acmefintech.co.ke',
    industry: 'financial_services_fintech',
  };
  plan: { name: string; status: string } | null = { name: 'Enterprise', status: 'active' };
  onboarding: { completed: boolean; completedAt: string | null } = {
    completed: false,
    completedAt: null,
  };
  personWrites: Array<Record<string, unknown>> = [];
  orgWrites: Array<Record<string, unknown>> = [];
  onboarded: CompleteOnboardingInput[] = [];

  async getPerson() {
    return { ...this.person };
  }
  async updatePerson(_userId: string, patch: Record<string, unknown>) {
    this.personWrites.push(patch);
    this.person = { ...this.person, ...patch } as typeof this.person;
  }
  async getOrganization() {
    return this.organization === null ? null : { ...this.organization };
  }
  async updateOrganization(_orgId: string, patch: Record<string, unknown>) {
    this.orgWrites.push(patch);
    if (this.organization !== null) {
      this.organization = { ...this.organization, ...patch } as NonNullable<
        typeof this.organization
      >;
    }
  }
  async getActivePlan() {
    return this.plan;
  }
  async onboardingStatus() {
    return { ...this.onboarding };
  }
  async completeOnboarding(input: CompleteOnboardingInput) {
    this.onboarded.push(input);
    this.onboarding = { completed: true, completedAt: input.completedAt.toISOString() };
  }
}

// ------------------------------------------------------------------- profile

describe('client profile', () => {
  it('builds the profile from the fixtures', async () => {
    const repo = new FakeClientRepo();
    const service = new ClientProfileService({ repo });
    const profile = await service.get(USER_ID, ORG_ID);

    expect(profile).toMatchObject({
      id: USER_ID,
      fullName: 'Wanjiru Kamau',
      jobTitle: 'CTO',
      email: 'w.kamau@acmefintech.co.ke',
      phone: '+254712345678',
      clientCode: 'VV-CL-48210',
      company: {
        name: 'Acme Fintech',
        primaryDomain: 'acmefintech.co.ke',
        industry: 'financial_services_fintech',
      },
      plan: { name: 'Enterprise', status: 'active' },
      updatedAt: '2026-09-01T09:00:00.000Z',
    });
  });

  it('reports no plan when there is none', async () => {
    const repo = new FakeClientRepo();
    repo.plan = null;
    const service = new ClientProfileService({ repo });
    const profile = await service.get(USER_ID, ORG_ID);
    expect(profile.plan).toBeNull();
  });

  it('refuses an account with no organisation', async () => {
    const repo = new FakeClientRepo();
    repo.organization = null;
    const service = new ClientProfileService({ repo });
    const error = await service.get(USER_ID, ORG_ID).catch((caught: unknown) => caught);
    expect((error as HttpError).status).toBe(403);
    expect((error as HttpError).code).toBe('no_org');
  });
});

describe('normaliseDomain', () => {
  it('reduces an https URL with a path to a bare hostname', () => {
    expect(normaliseDomain('https://acmefintech.co.ke/path', 'company.primaryDomain')).toBe(
      'acmefintech.co.ke',
    );
    expect(normaliseDomain('https://AcmeFintech.CO.KE/', 'company.primaryDomain')).toBe(
      'acmefintech.co.ke',
    );
    expect(normaliseDomain('acmefintech.co.ke', 'company.primaryDomain')).toBe('acmefintech.co.ke');
  });

  it('rejects http, a bare word and an empty value', () => {
    for (const bad of ['http://acmefintech.co.ke', 'acmefintech', '', 'ftp://x.co.ke']) {
      const error = normaliseDomain
        ? (() => {
            try {
              normaliseDomain(bad, 'company.primaryDomain');
              return null;
            } catch (caught) {
              return caught as HttpError;
            }
          })()
        : null;
      expect(error, bad).toBeInstanceOf(HttpError);
      expect(error?.code).toBe('validation_failed');
    }
  });

  it('is applied by PATCH before the org row is written', async () => {
    const repo = new FakeClientRepo();
    const service = new ClientProfileService({ repo });
    await service.update(USER_ID, ORG_ID, {
      fullName: 'Wanjiru Kamau',
      company: { name: 'Acme Fintech', primaryDomain: 'https://acmefintech.co.ke/path' },
    });
    expect(repo.orgWrites[0]).toMatchObject({ primaryDomain: 'acmefintech.co.ke' });
    expect(repo.personWrites[0]).toMatchObject({ fullName: 'Wanjiru Kamau' });
  });
});

// ---------------------------------------------------------------- onboarding

const ONBOARDING_BODY = {
  step1: {
    fullName: 'Wanjiru Kamau',
    dateOfBirth: '1990-04-02',
    phone: '+254712345678',
    email: 'w.kamau@acmefintech.co.ke',
    emailConfirm: 'w.kamau@acmefintech.co.ke',
  },
  step2: { career: 'cto' as const, entity: 'company' as const },
  step3: {
    recoveryQuestion: 'city_of_birth' as const,
    recoveryAnswer: 'Nairobi',
    declarations: { infoAccurate: true, authorisedTesting: true, termsAccepted: true } as const,
  },
};

describe('onboarding', () => {
  it('rejects a 15-year-old date of birth', () => {
    const fifteen = new Date(Date.UTC(2026 - 15, 8, 25)).toISOString().slice(0, 10);
    const error = (() => {
      try {
        assertAtLeast16(fifteen, NOW);
        return null;
      } catch (caught) {
        return caught as HttpError;
      }
    })();
    expect(error?.status).toBe(400);
    expect(error?.details).toEqual([
      { path: ['step1', 'dateOfBirth'], message: 'You must be at least 16 years old.' },
    ]);

    // Exactly sixteen is fine.
    const sixteen = new Date(Date.UTC(2026 - 16, 8, 24)).toISOString().slice(0, 10);
    expect(() => assertAtLeast16(sixteen, NOW)).not.toThrow();
  });

  it('refuses an email that is not the session address', async () => {
    const repo = new FakeClientRepo();
    const service = new OnboardingService({ repo, now: () => NOW });
    const error = await service
      .submit(USER_ID, 'someone.else@acmefintech.co.ke', ONBOARDING_BODY)
      .catch((caught: unknown) => caught);
    expect((error as HttpError).status).toBe(422);
    expect((error as HttpError).code).toBe('email_mismatch');
    expect(repo.onboarded).toHaveLength(0);
  });

  it('stores the recovery answer as scrypt and never as plaintext', async () => {
    const repo = new FakeClientRepo();
    const service = new OnboardingService({ repo, now: () => NOW });
    const result = await service.submit(USER_ID, ONBOARDING_BODY.step1.email, ONBOARDING_BODY);

    expect(result).toMatchObject({ completed: true, completedAt: NOW.toISOString() });
    expect(result.termsVersion).toBe(DEFAULT_TERMS_VERSION);

    const stored = repo.onboarded[0];
    expect(stored?.recoveryAnswerHash).toMatch(/^scrypt\$32768\$8\$1\$/);
    expect(stored?.recoveryAnswerHash).not.toContain('Nairobi');
    expect(stored?.recoveryAnswerHash).not.toContain('nairobi');
    expect(JSON.stringify(stored)).not.toContain('Nairobi');

    // The same answer verifies regardless of case or surrounding spaces.
    expect(verifySecret('Nairobi', stored?.recoveryAnswerHash ?? '')).toBe(true);
    expect(verifySecret(' nairobi ', stored?.recoveryAnswerHash ?? '')).toBe(true);
    expect(verifySecret('Mombasa', stored?.recoveryAnswerHash ?? '')).toBe(false);
  }, 20_000);

  it('maps the entity onto the account type and records the declarations', async () => {
    const repo = new FakeClientRepo();
    const service = new OnboardingService({ repo, now: () => NOW, termsVersion: '2026-09' });
    await service.submit(USER_ID, ONBOARDING_BODY.step1.email, ONBOARDING_BODY);
    expect(repo.onboarded[0]).toMatchObject({
      accountType: 'company',
      entity: 'company',
      career: 'cto',
      dateOfBirth: '1990-04-02',
      phone: '+254712345678',
      termsVersion: '2026-09',
      declarations: { infoAccurate: true, authorisedTesting: true, termsAccepted: true },
    });

    const individual = new FakeClientRepo();
    await new OnboardingService({ repo: individual, now: () => NOW }).submit(
      USER_ID,
      ONBOARDING_BODY.step1.email,
      { ...ONBOARDING_BODY, step2: { career: 'cto', entity: 'individual' } },
    );
    expect(individual.onboarded[0]?.accountType).toBe('individual');

    const corporation = new FakeClientRepo();
    await new OnboardingService({ repo: corporation, now: () => NOW }).submit(
      USER_ID,
      ONBOARDING_BODY.step1.email,
      { ...ONBOARDING_BODY, step2: { career: 'cto', entity: 'corporation' } },
    );
    expect(corporation.onboarded[0]?.accountType).toBe('company');
  });

  it('refuses a second submission', async () => {
    const repo = new FakeClientRepo();
    const service = new OnboardingService({ repo, now: () => NOW });
    await service.submit(USER_ID, ONBOARDING_BODY.step1.email, ONBOARDING_BODY);

    const error = await service
      .submit(USER_ID, ONBOARDING_BODY.step1.email, ONBOARDING_BODY)
      .catch((caught: unknown) => caught);
    expect((error as HttpError).status).toBe(409);
    expect((error as HttpError).code).toBe('already_completed');
    expect(repo.onboarded).toHaveLength(1);

    expect(await service.status(USER_ID)).toEqual({
      completed: true,
      completedAt: NOW.toISOString(),
    });
  });
});
