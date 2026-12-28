import type { FastifyPluginAsync, FastifyRequest } from 'fastify';
import fp from 'fastify-plugin';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { audited } from '../../../audit/audited.js';
import { asExecutor, type SqlExecutor } from '../../../audit/repo.js';
import { HttpError } from '../../../lib/http-error.js';
import type { ObjectStorage } from '../../../lib/object-storage.js';
import { AdminProductsService } from './service.js';
import { SqlAdminProductsRepo } from './repo.js';

const ProductIdParams = z.object({ id: z.string().uuid() });
const ProductInput = z.object({
  slug: z.string().min(2).max(80).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  name: z.string().trim().min(2).max(120),
  category: z.string().trim().min(2).max(80),
  description: z.string().trim().min(10).max(4000),
  features: z.array(z.string().trim().min(2).max(180)).max(10),
  priceUsdCents: z.number().int().positive().max(100_000_000),
  unitLabel: z.enum(['license', 'year', 'pack']),
  sortOrder: z.number().int().min(0).max(32767).default(0),
});
const UploadUrlBody = z.object({
  contentType: z.literal('application/zip'),
  sizeBytes: z.number().int().positive().max(100 * 1024 * 1024),
});
const ConfirmUploadBody = z.object({ objectKey: z.string().min(1).max(500) });

const ProductAdminView = z.object({
  id: z.string().uuid(),
  slug: z.string(),
  name: z.string(),
  category: z.string(),
  description: z.string(),
  features: z.array(z.string()),
  priceUsdCents: z.number().int(),
  unitLabel: z.enum(['license', 'year', 'pack']),
  active: z.boolean(),
  deliveryObjectKey: z.string().nullable(),
  sortOrder: z.number().int(),
  archivedAt: z.string().datetime().nullable(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
const ProductResponse = z.object({ data: ProductAdminView });
const ProductListResponse = z.object({ data: z.array(ProductAdminView), total: z.number().int() });
const DeleteResponse = z.object({ data: z.object({ id: z.string().uuid(), deleted: z.literal(true) }) });
const UploadUrlResponse = z.object({
  data: z.object({
    uploadUrl: z.string().url(),
    objectKey: z.string(),
    headers: z.record(z.string(), z.string()),
  }),
});

export interface AdminProductsRoutesOptions {
  /** Test seam. */
  storage?: Pick<ObjectStorage, 'presignPut' | 'head'>;
}

interface ProductAudit {
  message: string;
  details: Record<string, unknown>;
}

const adminProductsRoutes: FastifyPluginAsync<AdminProductsRoutesOptions> = async (fastify, options) => {
  const app = fastify.withTypeProvider<ZodTypeProvider>();
  // users:manage is currently held only by super_admin; the explicit role guard is defence in depth.
  const guard = [
    app.authenticate,
    app.requireStaff,
    app.requirePermission('users:manage'),
    app.requireRole('super_admin'),
  ];

  function serviceFor(tx?: SqlExecutor): AdminProductsService {
    if (tx === undefined && !app.hasDecorator('db')) {
      throw new HttpError(503, 'service_unavailable', 'Product management is unavailable');
    }
    const storage = options.storage ?? (app.hasDecorator('storage') ? app.storage : undefined);
    return new AdminProductsService({
      repo: new SqlAdminProductsRepo(tx ?? asExecutor(app.db)),
      storage,
    });
  }

  app.get(
    '/admin/products',
    { preHandler: guard, schema: { response: { 200: ProductListResponse } } },
    async () => {
      const data = await serviceFor().list();
      return { data, total: data.length };
    },
  );

  app.post(
    '/admin/products',
    {
      preHandler: guard,
      config: { rateLimitPolicy: 'sensitive' },
      schema: { body: ProductInput, response: { 201: ProductResponse } },
    },
    audited<FastifyRequest, { data: z.infer<typeof ProductAdminView>; audit: ProductAudit[] }>(
      {
        eventType: 'PRODUCT_CATALOG_CHANGED',
        subject: (_request, result) => result.data.id,
        message: (_request, result) => result.audit[0]?.message ?? 'Product created',
        details: (_request, result) => result.audit[0]?.details ?? {},
      },
      async (request, reply, ctx) => {
        const data = await serviceFor(asExecutor(ctx.tx)).create(ProductInput.parse(request.body));
        reply.status(201);
        return {
          data,
          audit: [{ message: `Created product ${data.slug}`, details: { slug: data.slug, published: false } }],
        };
      },
    ),
  );

  app.patch(
    '/admin/products/:id',
    {
      preHandler: guard,
      config: { rateLimitPolicy: 'sensitive' },
      schema: { params: ProductIdParams, body: ProductInput, response: { 200: ProductResponse } },
    },
    audited<FastifyRequest, { data: z.infer<typeof ProductAdminView>; audit: ProductAudit[] }>(
      {
        eventType: 'PRODUCT_CATALOG_CHANGED',
        subject: (_request, result) => result.data.id,
        message: (_request, result) => result.audit[0]?.message ?? 'Product updated',
        details: (_request, result) => result.audit[0]?.details ?? {},
      },
      async (request, _reply, ctx) => {
        const { id } = ProductIdParams.parse(request.params);
        const data = await serviceFor(asExecutor(ctx.tx)).update(id, ProductInput.parse(request.body));
        return { data, audit: [{ message: `Updated product ${data.slug}`, details: { slug: data.slug } }] };
      },
    ),
  );

  for (const state of ['publish', 'unpublish', 'archive'] as const) {
    app.post(
      `/admin/products/:id/${state}`,
      {
        preHandler: guard,
        config: { rateLimitPolicy: 'sensitive' },
        schema: { params: ProductIdParams, response: { 200: ProductResponse } },
      },
      audited<FastifyRequest, { data: z.infer<typeof ProductAdminView>; audit: ProductAudit[] }>(
        {
          eventType: 'PRODUCT_CATALOG_CHANGED',
          subject: (_request, result) => result.data.id,
          message: (_request, result) => result.audit[0]?.message ?? 'Product state changed',
          details: (_request, result) => result.audit[0]?.details ?? {},
        },
        async (request, _reply, ctx) => {
          const { id } = ProductIdParams.parse(request.params);
          const data = await serviceFor(asExecutor(ctx.tx)).setState(id, state);
          const verb = state === 'publish' ? 'Published' : state === 'unpublish' ? 'Unpublished' : 'Archived';
          return { data, audit: [{ message: `${verb} product ${data.slug}`, details: { slug: data.slug, action: state } }] };
        },
      ),
    );
  }

  app.delete(
    '/admin/products/:id',
    {
      preHandler: guard,
      config: { rateLimitPolicy: 'sensitive' },
      schema: { params: ProductIdParams, response: { 200: DeleteResponse } },
    },
    audited<FastifyRequest, { data: { id: string; deleted: true }; audit: ProductAudit[] }>(
      {
        eventType: 'PRODUCT_CATALOG_CHANGED',
        subject: (_request, result) => result.data.id,
        message: (_request, result) => result.audit[0]?.message ?? 'Product deleted',
        details: (_request, result) => result.audit[0]?.details ?? {},
      },
      async (request, _reply, ctx) => {
        const { id } = ProductIdParams.parse(request.params);
        await serviceFor(asExecutor(ctx.tx)).delete(id);
        return { data: { id, deleted: true }, audit: [{ message: 'Deleted unused product', details: { id } }] };
      },
    ),
  );

  app.post(
    '/admin/products/:id/upload-url',
    {
      preHandler: guard,
      config: { rateLimitPolicy: 'sensitive' },
      schema: { params: ProductIdParams, body: UploadUrlBody, response: { 200: UploadUrlResponse } },
    },
    async (request) => {
      const { id } = ProductIdParams.parse(request.params);
      const result = await serviceFor().createUploadUrl(id, UploadUrlBody.parse(request.body));
      return { data: result };
    },
  );

  app.post(
    '/admin/products/:id/confirm-upload',
    {
      preHandler: guard,
      config: { rateLimitPolicy: 'sensitive' },
      schema: { params: ProductIdParams, body: ConfirmUploadBody, response: { 200: ProductResponse } },
    },
    audited<FastifyRequest, { data: z.infer<typeof ProductAdminView>; audit: ProductAudit[] }>(
      {
        eventType: 'PRODUCT_CATALOG_CHANGED',
        subject: (_request, result) => result.data.id,
        message: (_request, result) => result.audit[0]?.message ?? 'Product archive attached',
        details: (_request, result) => result.audit[0]?.details ?? {},
      },
      async (request, _reply, ctx) => {
        const { id } = ProductIdParams.parse(request.params);
        const { objectKey } = ConfirmUploadBody.parse(request.body);
        const data = await serviceFor(asExecutor(ctx.tx)).confirmUpload(id, objectKey);
        return {
          data,
          audit: [{ message: `Attached download archive to ${data.slug}`, details: { slug: data.slug } }],
        };
      },
    ),
  );
};

export default fp(adminProductsRoutes, { name: 'admin-products-routes' });
