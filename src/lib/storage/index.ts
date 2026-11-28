import { env } from "../env";
import { IStorageProvider } from "./types";
import { memoryStorage } from "./memory-storage";
import { R2StorageProvider } from "./r2-storage";

let storageInstance: IStorageProvider | null = null;

export function getStorageProvider(): IStorageProvider {
  if (storageInstance) return storageInstance;

  if (
    (env.STORAGE_PROVIDER === "r2" || env.STORAGE_PROVIDER === "s3") &&
    env.R2_ACCOUNT_ID &&
    env.R2_ACCESS_KEY_ID &&
    env.R2_SECRET_ACCESS_KEY
  ) {
    storageInstance = new R2StorageProvider({
      accountId: env.R2_ACCOUNT_ID,
      accessKeyId: env.R2_ACCESS_KEY_ID,
      secretAccessKey: env.R2_SECRET_ACCESS_KEY,
      bucketName: env.R2_BUCKET_NAME,
    });
  } else {
    // Default to in-memory storage for test/local/dev
    storageInstance = memoryStorage;
  }

  return storageInstance;
}

export * from "./types";
export * from "./memory-storage";
export * from "./r2-storage";
