# TidyFlow — AI-Powered File Intelligence & Workspace Organizer

> Turn messy ZIP archives into organized, searchable, reviewable, and exportable workspaces—with a safe, explicit cleanup workflow after successful exports.

[![Vercel Ready](https://img.shields.io/badge/Vercel-Compatible-black?logo=vercel)](https://vercel.com)
[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FRoschak%2Ftidyflow&env=DATABASE_URL,DIRECT_DATABASE_URL,STORAGE_PROVIDER,AI_PROVIDER,AI_API_KEY,REDIS_URL,AUTH_SECRET&project-name=tidyflow&repository-name=tidyflow)
[![Next.js 15](https://img.shields.io/badge/Next.js-15-black?logo=next.js)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-blue?logo=typescript)](https://www.typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-CSS-38B2AC?logo=tailwind-css)](https://tailwindcss.com)
[![Prisma ORM](https://img.shields.io/badge/Prisma-PostgreSQL-2D3748?logo=prisma)](https://prisma.io)

---

## 🌟 Overview

TidyFlow is a production-grade file intelligence platform designed for individuals and teams with mixed project archives, downloads, and cluttered storage. Users upload a messy ZIP archive, TidyFlow inventories and extracts supported document text safely, recommends categories and tags with AI confidence scores, provides an interactive review and search experience, and packages selected collections into clean ZIP downloads.

A core, first-class feature of TidyFlow is its **Post-Export Lifecycle Management**: users can choose to **Keep** files in their active workspace, **Mark Downloaded & Archive** (hides them from active views while preserving recoverability), or **Confirm Cleanup of Working Copies** (safely reclaiming storage for exact manifest items while preserving the original uploaded ZIP by default).

---

## 🏗️ Architecture & Tech Stack

- **Frontend:** Next.js 15 (App Router), React 19, TypeScript strict mode, Tailwind CSS, Lucide icons.
- **Backend & APIs:** Next.js Route Handlers with Zod request validation.
- **Database:** PostgreSQL (Neon / Supabase compatible) with Prisma ORM.
- **Object Storage:** Cloudflare R2 / S3 abstraction with presigned direct-to-storage upload URLs (bypassing serverless upload limits) and an in-memory/mock provider for offline testing.
- **Background Worker:** Standalone worker powered by Redis + BullMQ (deployable on Railway / Render) ensuring long-running ZIP processing never blocks Vercel functions.
- **AI Classification:** Provider-independent AI abstraction (`AIProvider`) with schema validation, prompt-injection defenses (untrusted data containment), and offline rule-based heuristic mock classifier.
- **Security:** Zip-Slip path traversal prevention, decompression bomb quotas, and zero execution of archive contents.
- **Testing:** Vitest test suites (unit, integration, and security tests).

---

## 🚀 Quick Start

### 1. Prerequisites
- Node.js 18+ (tested on Node v26)
- npm or pnpm

### 2. Installation
```bash
git clone <repo-url>
cd tidyflow
npm install
```

### 3. Setup Environment
```bash
cp .env.example .env
```
Generate Prisma client:
```bash
npm run db:generate
```

### 4. Run Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

### 5. Run Background Worker (Optional for live queue processing)
```bash
npm run worker
```

### 6. Run Test Suites & Typecheck
```bash
# Run Vitest test suites (Unit, Integration, Security)
npm test

# Run TypeScript strict checks
npm run typecheck

# Build for production
npm run build
```

---

## ⚡ Direct Deployment on Vercel

You can deploy TidyFlow to Vercel in just a few clicks:

1. **One-Click Deploy:** Click the **Deploy with Vercel** button above or import your repository directly at [vercel.com/new](https://vercel.com/new).
2. **Configure Environment Variables:**
   - `DATABASE_URL`: Connection string from [Neon](https://neon.tech) or [Supabase](https://supabase.com).
   - `DIRECT_DATABASE_URL`: Direct non-pooled connection string (optional, for migrations).
   - `STORAGE_PROVIDER`: `memory` (for instant zero-config testing) or `r2` (Cloudflare R2 for production).
   - `AI_PROVIDER`: `mock` (built-in rule-based classifier) or `gemini` / `openai`.
   - `AUTH_SECRET`: Random 32+ character string.
3. **Database Migration:**
   Push your database schema once using:
   ```bash
   npx prisma db push
   ```
   or run `npm run db:deploy`.

---

## 📖 Documentation
- [docs/STACK_MIGRATION_AUDIT.md](docs/STACK_MIGRATION_AUDIT.md): Stack audit report.
- [docs/STACK_MIGRATION_PLAN.md](docs/STACK_MIGRATION_PLAN.md): Technical migration plan.
- [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md): Complete Vercel, Neon, Cloudflare R2, and Railway deployment guide.
- [docs/PRD_TidyFlow.md](docs/PRD_TidyFlow.md): Full product specification.
- [docs/WORKFLOW_AND_CLI.md](docs/WORKFLOW_AND_CLI.md): Workflow diagrams and CLI instructions.
