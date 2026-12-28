import { randomUUID } from 'node:crypto';
import { HttpError } from '../../../lib/http-error.js';
import type { ObjectStorage } from '../../../lib/object-storage.js';
import type {
  AdminProduct,
  AdminProductInput,
  AdminProductsRepo,
  ProductState,
} from './repo.js';

export const PRODUCT_ARCHIVE_MAX_BYTES = 100 * 1024 * 1024;

function isUniqueViolation(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === '23505';
}

export class AdminProductsService {
  private readonly repo: AdminProductsRepo;
  private readonly storage: Pick<ObjectStorage, 'presignPut' | 'head'> | undefined;

  constructor(deps: {
    repo: AdminProductsRepo;
    storage?: Pick<ObjectStorage, 'presignPut' | 'head'>;
  }) {
    this.repo = deps.repo;
    this.storage = deps.storage;
  }

  list(): Promise<AdminProduct[]> {
    return this.repo.list();
  }

  async create(input: AdminProductInput): Promise<AdminProduct> {
    try {
      return await this.repo.create(input);
    } catch (error) {
      if (isUniqueViolation(error)) throw HttpError.conflict('product_slug_taken', 'That product URL slug is already in use');
      throw error;
    }
  }

  async update(id: string, input: AdminProductInput): Promise<AdminProduct> {
    try {
      const row = await this.repo.update(id, input);
      if (row === null) throw HttpError.notFound();
      return row;
    } catch (error) {
      if (isUniqueViolation(error)) throw HttpError.conflict('product_slug_taken', 'That product URL slug is already in use');
      throw error;
    }
  }

  async setState(id: string, state: ProductState): Promise<AdminProduct> {
    const row = await this.repo.setState(id, state);
    if (row === null) throw HttpError.notFound();
    return row;
  }

  async delete(id: string): Promise<void> {
    const row = await this.repo.findById(id);
    if (row === null) throw HttpError.notFound();
    if (await this.repo.isInUse(id)) {
      throw new HttpError(
        409,
        'product_in_use',
        'This product has purchase or invoice history. Archive it instead of deleting it.',
      );
    }
    await this.repo.delete(id);
  }

  async createUploadUrl(
    id: string,
    input: { contentType: string; sizeBytes: number },
  ): Promise<{ uploadUrl: string; objectKey: string; headers: Record<string, string> }> {
    await this.requireProduct(id);
    if (
      input.contentType !== 'application/zip' ||
      !Number.isInteger(input.sizeBytes) ||
      input.sizeBytes <= 0 ||
      input.sizeBytes > PRODUCT_ARCHIVE_MAX_BYTES
    ) {
      throw new HttpError(422, 'invalid_upload', 'Upload a ZIP archive no larger than 100 MB');
    }
    if (this.storage === undefined) {
      throw new HttpError(503, 'service_unavailable', 'Product file storage is unavailable');
    }
    const objectKey = `store/products/${id}/${randomUUID()}.zip`;
    const upload = await this.storage.presignPut({
      key: objectKey,
      contentType: input.contentType,
      maxBytes: input.sizeBytes,
      expiresSec: 300,
    });
    return { uploadUrl: upload.url, objectKey, headers: upload.headers };
  }

  async confirmUpload(id: string, objectKey: string): Promise<AdminProduct> {
    await this.requireProduct(id);
    if (!objectKey.startsWith(`store/products/${id}/`) || !objectKey.endsWith('.zip')) {
      throw HttpError.badRequest('validation_failed', [
        { path: ['objectKey'], message: 'Invalid product archive key' },
      ]);
    }
    if (this.storage === undefined) {
      throw new HttpError(503, 'service_unavailable', 'Product file storage is unavailable');
    }
    const metadata = await this.storage.head(objectKey);
    if (
      metadata === null ||
      metadata.size <= 0 ||
      metadata.size > PRODUCT_ARCHIVE_MAX_BYTES ||
      metadata.contentType !== 'application/zip'
    ) {
      throw new HttpError(422, 'invalid_upload', 'The uploaded ZIP archive could not be verified');
    }
    const row = await this.repo.setArchive(id, objectKey);
    if (row === null) throw HttpError.notFound();
    return row;
  }

  private async requireProduct(id: string): Promise<AdminProduct> {
    const row = await this.repo.findById(id);
    if (row === null || row.archivedAt !== null) throw HttpError.notFound();
    return row;
  }
}
