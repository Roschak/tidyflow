# TidyFlow Production Deployment Guide (Vercel-Ready Stack)

## Architecture Overview

```text
┌─────────────────────────────────────────────────────────────┐
│                 Vercel Edge / Serverless                    │
│  - Next.js 15 App Router Frontend                           │
│  - API Route Handlers (Workspace, File, Export, Lifecycle)  │
│  - Presigned R2 Direct Upload URLs                          │
└──────────────┬──────────────────────────────┬───────────────┘
               │                              │
               ▼                              ▼
┌──────────────────────────────┐ ┌─────────────────────────────┐
│  PostgreSQL (Neon/Supabase)  │ │ Cloudflare R2 Object Storage │
│  - Pooled serverless driver  │ │ - Uploaded source ZIPs       │
│  - Prisma ORM migrations     │ │ - Stored working copies      │
│  - Immutable export manifests│ │ - Generated tidy ZIP exports │
└──────────────▲───────────────┘ └─────────────▲───────────────┘
               │                               │
               └───────────────┬───────────────┘
                               │
┌──────────────────────────────┴──────────────────────────────┐
│       Independent Background Worker (Railway / Render)      │
│  - Redis / BullMQ queue consumer                            │
│  - Long-running ZIP extraction (Zip-Slip & Quota defense)   │
│  - Bounded document text extraction (TXT, MD, PDF, DOCX)    │
│  - AI classification service (Gemini / OpenAI / Mock)       │
│  - Export ZIP packaging engine                              │
│  - Confirmed post-export cleanup service                    │
└─────────────────────────────────────────────────────────────┘
```

---

## 1. Database Setup (Neon or Supabase PostgreSQL)

1. Create a project at [Neon](https://neon.tech) or [Supabase](https://supabase.com).
2. Obtain two connection strings:
   - **Pooled connection string** (e.g. Neon connection pooler with `pgbouncer=true`): assign to `DATABASE_URL`.
   - **Direct connection string** (non-pooled connection for migrations): assign to `DIRECT_DATABASE_URL`.
3. Apply schema migrations:
   ```bash
   npx prisma migrate deploy
   ```

---

## 2. Object Storage Setup (Cloudflare R2)

1. Go to Cloudflare Dashboard -> **R2 Object Storage**.
2. Create a bucket named `tidyflow-storage`.
3. Generate API tokens with **Admin Read & Write** permissions for the bucket.
4. Set the following environment variables:
   - `STORAGE_PROVIDER="r2"`
   - `R2_ACCOUNT_ID="<your-cloudflare-account-id>"`
   - `R2_ACCESS_KEY_ID="<your-access-key-id>"`
   - `R2_SECRET_ACCESS_KEY="<your-secret-access-key>"`
   - `R2_BUCKET_NAME="tidyflow-storage"`

---

## 3. Redis Queue Setup (Upstash / Railway)

1. Provision a managed Redis instance (e.g. [Upstash Redis](https://upstash.com)).
2. Copy the Redis URI (format: `redis://default:password@host:port`).
3. Assign to `REDIS_URL`.

---

## 4. Frontend & API Deployment on Vercel

1. Push this repository to GitHub or GitLab.
2. In Vercel, click **Import Project** and select this repository.
3. In **Project Settings -> Environment Variables**, configure:
   - `DATABASE_URL`
   - `DIRECT_DATABASE_URL`
   - `STORAGE_PROVIDER` (`r2` or `memory` for test)
   - `R2_ACCOUNT_ID`
   - `R2_ACCESS_KEY_ID`
   - `R2_SECRET_ACCESS_KEY`
   - `R2_BUCKET_NAME`
   - `AI_PROVIDER` (`gemini`, `openai`, or `mock`)
   - `AI_API_KEY`
   - `REDIS_URL`
   - `AUTH_SECRET`
4. The included `vercel.json` automatically runs `prisma generate && next build`.
5. Deploy.

---

## 5. Background Worker Deployment (Railway or Render)

Because Vercel serverless functions have strict execution time limits, long-running ZIP processing is handled by the dedicated worker.

### Deploying to Railway:
1. Create a new service from the same Git repository in Railway.
2. Set the start command to:
   ```bash
   npm run worker
   ```
3. Attach the same environment variables (`DATABASE_URL`, `REDIS_URL`, `STORAGE_PROVIDER`, `R2_*`, `AI_*`).
4. The worker automatically registers and consumes jobs from BullMQ.

---

## 6. Verification & Health Check

After deployment:
1. Open the Vercel app URL.
2. Create a workspace (e.g. `Showcase Demo`).
3. Upload a sample ZIP package.
4. Verify extraction, AI categorization, and review queue.
5. Create a clean ZIP export.
6. Test post-export action:
   - **Keep**: Files remain visible.
   - **Archive**: Files disappear from active library but remain in archive view.
   - **Confirmed Cleanup**: Exact working copies and derived text are deleted; original source ZIP remains preserved.
