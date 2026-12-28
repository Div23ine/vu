import { describe, expect, it, vi } from 'vitest';
import { HttpError } from '../../../lib/http-error.js';
import type { AdminProduct, AdminProductsRepo, ProductState } from './repo.js';
import { AdminProductsService } from './service.js';

const ID = '11111111-1111-4111-8111-111111111111';

function product(overrides: Partial<AdminProduct> = {}): AdminProduct {
  return {
    id: ID,
    slug: 'reconvault-pro',
    name: 'ReconVault Pro',
    category: 'Recon',
    description: 'Continuous asset discovery and monitoring.',
    features: ['Asset discovery'],
    priceUsdCents: 4900,
    unitLabel: 'license',
    active: false,
    deliveryObjectKey: null,
    sortOrder: 0,
    archivedAt: null,
    createdAt: '2026-12-28T00:00:00.000Z',
    updatedAt: '2026-12-28T00:00:00.000Z',
    ...overrides,
  };
}

class FakeRepo implements AdminProductsRepo {
  row: AdminProduct | null = product();
  used = false;
  deleted = false;
  lastState: ProductState | null = null;
  lastObjectKey: string | null = null;

  async list() { return this.row === null ? [] : [this.row]; }
  async findById() { return this.row; }
  async create() { const created = product(); this.row = created; return created; }
  async update(_id: string, input: Parameters<AdminProductsRepo['update']>[1]) {
    this.row = product(input);
    return this.row;
  }
  async setState(_id: string, state: ProductState) {
    this.lastState = state;
    this.row = product({
      active: state === 'publish',
      archivedAt: state === 'archive' ? new Date().toISOString() : null,
    });
    return this.row;
  }
  async isInUse() { return this.used; }
  async delete() { this.deleted = true; this.row = null; }
  async setArchive(_id: string, objectKey: string) {
    this.lastObjectKey = objectKey;
    this.row = product({ deliveryObjectKey: objectKey });
    return this.row;
  }
}

describe('AdminProductsService', () => {
  it('allows permanent deletion only when there is no purchase or invoice history', async () => {
    const repo = new FakeRepo();
    const service = new AdminProductsService({ repo });
    repo.used = true;
    await expect(service.delete(ID)).rejects.toMatchObject({ status: 409, code: 'product_in_use' });
    expect(repo.deleted).toBe(false);
    repo.used = false;
    await service.delete(ID);
    expect(repo.deleted).toBe(true);
  });

  it('distinguishes publish, unpublish and archive actions', async () => {
    const repo = new FakeRepo();
    const service = new AdminProductsService({ repo });
    await service.setState(ID, 'publish');
    expect(repo.lastState).toBe('publish');
    await service.setState(ID, 'unpublish');
    expect(repo.lastState).toBe('unpublish');
    await service.setState(ID, 'archive');
    expect(repo.lastState).toBe('archive');
    await service.setState(ID, 'restore');
    expect(repo.lastState).toBe('restore');
  });

  it('issues short-lived ZIP upload URLs within the product storage prefix', async () => {
    const repo = new FakeRepo();
    const storage = {
      presignPut: vi.fn(async () => ({ url: 'https://upload.test/signed', headers: { 'Content-Type': 'application/zip' } })),
      head: vi.fn(async () => ({ size: 128, contentType: 'application/zip' })),
    };
    const service = new AdminProductsService({ repo, storage });
    const result = await service.createUploadUrl(ID, { contentType: 'application/zip', sizeBytes: 128 });
    expect(result.objectKey).toMatch(new RegExp(`^store/products/${ID}/[0-9a-f-]+\\.zip$`));
    expect(storage.presignPut).toHaveBeenCalledWith(expect.objectContaining({
      key: result.objectKey,
      contentType: 'application/zip',
      maxBytes: 128,
      expiresSec: 300,
    }));
    await expect(service.createUploadUrl(ID, { contentType: 'text/plain', sizeBytes: 12 }))
      .rejects.toMatchObject({ status: 422 });
  });

  it('verifies an uploaded ZIP before attaching it to a product', async () => {
    const repo = new FakeRepo();
    const storage = {
      presignPut: vi.fn(async () => ({ url: 'https://upload.test/signed', headers: {} })),
      head: vi.fn(async () => ({ size: 128, contentType: 'application/zip' })),
    };
    const service = new AdminProductsService({ repo, storage });
    const key = `store/products/${ID}/archive.zip`;
    const saved = await service.confirmUpload(ID, key);
    expect(saved.deliveryObjectKey).toBe(key);
    expect(repo.lastObjectKey).toBe(key);
    await expect(service.confirmUpload(ID, 'store/products/another/archive.zip'))
      .rejects.toMatchObject({ status: 400 });
    storage.head.mockResolvedValue({ size: 0, contentType: 'application/zip' });
    await expect(service.confirmUpload(ID, key)).rejects.toMatchObject({ status: 422 });
  });

  it('returns not found for missing products', async () => {
    const repo = new FakeRepo();
    repo.row = null;
    const service = new AdminProductsService({ repo });
    await expect(service.setState(ID, 'publish')).rejects.toBeInstanceOf(HttpError);
  });
});
