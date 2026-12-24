import type { FastifyPluginAsync, FastifyRequest } from 'fastify';
import fp from 'fastify-plugin';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { createHash } from 'node:crypto';
import { audited } from '../../../audit/audited.js';
import { HttpError } from '../../../lib/http-error.js';

const InvestigationBody = z.object({
  type: z.enum(['ip', 'domain', 'bitcoin', 'evm']),
  target: z.string().min(1).max(256),
  policyAccepted: z.literal(true),
  policyVersion: z.string().min(1).max(40),
});
const InvestigationResponse = z.object({ data: z.unknown() });

type IntelligenceAuditResult = {
  data: unknown;
  type: z.infer<typeof InvestigationBody>['type'];
  policyVersion: string;
  fingerprint: string;
};

const intelligenceRoutes: FastifyPluginAsync = async (fastify) => {
  const app = fastify.withTypeProvider<ZodTypeProvider>();

  app.post(
    '/intelligence/investigations',
    {
      preHandler: [app.authenticate, app.requirePermission('scans:create')],
      config: { rateLimitPolicy: 'sensitive' },
      schema: {
        body: InvestigationBody,
        response: { 200: InvestigationResponse },
      },
    },
    audited<FastifyRequest, IntelligenceAuditResult>(
      {
        eventType: 'INTELLIGENCE_LOOKUP',
        subject: (_request, result) => result.fingerprint,
        message: (_request, result) => `Intelligence lookup submitted for ${result.type}`,
        details: (_request, result) => ({
          type: result.type,
          targetFingerprint: result.fingerprint,
          policyVersion: result.policyVersion,
        }),
      },
      async (request) => {
        const body = InvestigationBody.parse(request.body);
        const engineUrl = app.env.INTELLIGENCE_ENGINE_URL;
        if (!engineUrl) {
          throw new HttpError(503, 'service_unavailable', 'The intelligence engine is not configured');
        }

        let token: string;
        try {
          token = await app.secrets.get('INTELLIGENCE_SERVICE_TOKEN');
        } catch {
          throw new HttpError(503, 'service_unavailable', 'The intelligence engine credentials are not configured');
        }

        let upstream: Response;
        try {
          upstream = await fetch(`${engineUrl.replace(/\/$/, '')}/v1/investigations`, {
            method: 'POST',
            headers: {
              authorization: `Bearer ${token}`,
              'content-type': 'application/json',
              accept: 'application/json',
            },
            body: JSON.stringify(body),
            signal: AbortSignal.timeout(12_000),
          });
        } catch {
          throw new HttpError(503, 'intelligence_unavailable', 'The intelligence engine is temporarily unavailable');
        }

        const payload: unknown = await upstream.json().catch(() => null);
        if (!upstream.ok) {
          const message =
            typeof payload === 'object' && payload !== null && 'message' in payload &&
            typeof payload.message === 'string'
              ? payload.message
              : 'The intelligence source could not complete this lookup';
          throw new HttpError(
            upstream.status === 422 ? 422 : upstream.status === 429 ? 429 : 502,
            upstream.status === 422 ? 'validation_failed' : 'intelligence_source_error',
            message,
          );
        }

        const data =
          typeof payload === 'object' && payload !== null && 'data' in payload
            ? payload.data
            : null;
        if (data === null) {
          throw new HttpError(502, 'intelligence_source_error', 'The intelligence engine returned an invalid response');
        }

        return {
          data,
          type: body.type,
          policyVersion: body.policyVersion,
          fingerprint: createHash('sha256').update(body.target).digest('hex').slice(0, 20),
        };
      },
    ),
  );
};

export default fp(intelligenceRoutes, { name: 'intelligence-routes' });
