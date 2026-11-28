import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.string().default("postgresql://postgres:postgres@localhost:5432/tidyflow?sslmode=disable"),
  DIRECT_DATABASE_URL: z.string().optional(),
  NEXT_PUBLIC_APP_URL: z.string().default("http://localhost:3000"),
  STORAGE_PROVIDER: z.enum(["r2", "s3", "memory", "local"]).default("memory"),
  R2_ACCOUNT_ID: z.string().optional(),
  R2_ACCESS_KEY_ID: z.string().optional(),
  R2_SECRET_ACCESS_KEY: z.string().optional(),
  R2_BUCKET_NAME: z.string().default("tidyflow-storage"),
  R2_PUBLIC_DOMAIN: z.string().optional(),
  AI_PROVIDER: z.enum(["mock", "gemini", "openai", "anthropic"]).default("mock"),
  AI_API_KEY: z.string().optional(),
  AI_MODEL: z.string().default("gemini-1.5-flash"),
  REDIS_URL: z.string().default("redis://localhost:6379"),
  AUTH_SECRET: z.string().default("default-development-secret-key-32-chars-tidyflow"),
  MAX_UPLOAD_SIZE_BYTES: z.coerce.number().default(524288000), // 500MB
  MAX_DECOMPRESSED_SIZE_BYTES: z.coerce.number().default(2147483648), // 2GB
  MAX_FILE_COUNT: z.coerce.number().default(10000),
  MAX_COMPRESSION_RATIO: z.coerce.number().default(100),
  MAX_TEXT_EXTRACTION_BYTES: z.coerce.number().default(1048576), // 1MB
});

const emptyToUndefined = (val: string | undefined) =>
  typeof val === "string" && val.trim() === "" ? undefined : val;

export const env = envSchema.parse({
  DATABASE_URL: emptyToUndefined(process.env.DATABASE_URL),
  DIRECT_DATABASE_URL: emptyToUndefined(process.env.DIRECT_DATABASE_URL),
  NEXT_PUBLIC_APP_URL:
    emptyToUndefined(process.env.NEXT_PUBLIC_APP_URL) ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined),
  STORAGE_PROVIDER: emptyToUndefined(process.env.STORAGE_PROVIDER),
  R2_ACCOUNT_ID: emptyToUndefined(process.env.R2_ACCOUNT_ID),
  R2_ACCESS_KEY_ID: emptyToUndefined(process.env.R2_ACCESS_KEY_ID),
  R2_SECRET_ACCESS_KEY: emptyToUndefined(process.env.R2_SECRET_ACCESS_KEY),
  R2_BUCKET_NAME: emptyToUndefined(process.env.R2_BUCKET_NAME),
  R2_PUBLIC_DOMAIN: emptyToUndefined(process.env.R2_PUBLIC_DOMAIN),
  AI_PROVIDER: emptyToUndefined(process.env.AI_PROVIDER),
  AI_API_KEY: emptyToUndefined(process.env.AI_API_KEY),
  AI_MODEL: emptyToUndefined(process.env.AI_MODEL),
  REDIS_URL: emptyToUndefined(process.env.REDIS_URL),
  AUTH_SECRET: emptyToUndefined(process.env.AUTH_SECRET),
  MAX_UPLOAD_SIZE_BYTES: emptyToUndefined(process.env.MAX_UPLOAD_SIZE_BYTES),
  MAX_DECOMPRESSED_SIZE_BYTES: emptyToUndefined(process.env.MAX_DECOMPRESSED_SIZE_BYTES),
  MAX_FILE_COUNT: emptyToUndefined(process.env.MAX_FILE_COUNT),
  MAX_COMPRESSION_RATIO: emptyToUndefined(process.env.MAX_COMPRESSION_RATIO),
  MAX_TEXT_EXTRACTION_BYTES: emptyToUndefined(process.env.MAX_TEXT_EXTRACTION_BYTES),
});
