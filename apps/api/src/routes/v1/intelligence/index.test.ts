import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

describe('intelligence route contract', () => {
  it('requires authentication and explicit policy acceptance', () => {
    const source = readFileSync(new URL('./index.ts', import.meta.url), 'utf8');
    expect(source).toContain('app.authenticate');
    expect(source).toContain("app.requirePermission('scans:create')");
    expect(source).toContain('policyAccepted: z.literal(true)');
    expect(source).toContain("policyVersion: z.string().min(1)");
  });

  it('keeps the internal engine token on the server', () => {
    const source = readFileSync(new URL('./index.ts', import.meta.url), 'utf8');
    expect(source).toContain("app.secrets.get('INTELLIGENCE_SERVICE_TOKEN')");
    expect(source).not.toContain('process.env.INTELLIGENCE_SERVICE_TOKEN');
  });
});
