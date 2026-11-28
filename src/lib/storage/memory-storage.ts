import { IStorageProvider } from "./types";

export class MemoryStorageProvider implements IStorageProvider {
  private store = new Map<string, { data: Buffer; contentType: string }>();

  async upload(key: string, data: Buffer, contentType = "application/octet-stream"): Promise<string> {
    this.store.set(key, { data, contentType });
    return key;
  }

  async download(key: string): Promise<Buffer> {
    const item = this.store.get(key);
    if (!item) {
      throw new Error(`File not found in storage: ${key}`);
    }
    return item.data;
  }

  async getSignedUploadUrl(key: string, contentType: string, _expiresInSeconds = 3600): Promise<string> {
    // In-memory mock upload url pointing to a mock endpoint or key
    return `/api/mock-upload?key=${encodeURIComponent(key)}&contentType=${encodeURIComponent(contentType)}`;
  }

  async getSignedDownloadUrl(key: string, _expiresInSeconds = 3600): Promise<string> {
    return `/api/mock-download?key=${encodeURIComponent(key)}`;
  }

  async delete(key: string): Promise<boolean> {
    return this.store.delete(key);
  }

  async deleteMany(keys: string[]): Promise<number> {
    let count = 0;
    for (const key of keys) {
      if (this.store.delete(key)) count++;
    }
    return count;
  }

  async exists(key: string): Promise<boolean> {
    return this.store.has(key);
  }

  clear(): void {
    this.store.clear();
  }
}

export const memoryStorage = new MemoryStorageProvider();
