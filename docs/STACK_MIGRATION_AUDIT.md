# TidyFlow Stack Migration Audit

**Date:** 2026-11-28  
**Audit Purpose:** Evaluate existing repository against the official target Vercel-ready tech stack.

## 1. Current Repository Inspection

### Architecture & Framework
- **Current Framework:** .NET 10.0 (LTS) Solution (`TidyFlow.slnx`).
- **Projects:**
  - `src/TidyFlow.Domain` (.NET 10 class library)
  - `src/TidyFlow.Contracts` (.NET 10 class library)
  - `src/TidyFlow.Application` (.NET 10 class library)
  - `src/TidyFlow.Infrastructure` (.NET 10 class library with `Microsoft.EntityFrameworkCore.Sqlite` 10.0.15)
  - `src/TidyFlow.Api` (ASP.NET Core Web API)
  - `src/TidyFlow.Web` (Blazor Web App with Server Interactivity)
  - `tests/TidyFlow.UnitTests` (xUnit)
  - `tests/TidyFlow.IntegrationTests` (xUnit)
  - `tests/TidyFlow.SecurityTests` (xUnit)

### Existing Features & Progress
- **Phase 0 Bootstrap:** Completed. Solution structure, project references, basic directory hierarchy, `.gitignore`, initial test suites, and documentation setup.
- **Business Logic Status:** Only project skeletons and architecture boundaries were created. No database tables, migrations, or data exist yet.
- **Documentation:** Full PRD (`docs/PRD_TidyFlow.md`), Workflow & CLI instructions (`docs/WORKFLOW_AND_CLI.md`), and Implementation Plan (`docs/IMPLEMENTATION_PLAN.md`) are present and preserved.

## 2. Incompatibilities with Official Target Stack

| Dimension | Current State | Target Stack | Migration Assessment |
|---|---|---|---|
| **Hosting Platform** | .NET Runtime (Server-based) | Vercel (Serverless / Edge) | Incompatible with Vercel edge/serverless runtime; requires Next.js with Route Handlers. |
| **Frontend** | Blazor Web (C# / Razor) | Next.js + React + TypeScript + Tailwind CSS | Must transition to Next.js App Router with TypeScript strict mode. |
| **Backend / API** | ASP.NET Core Web API | Next.js Route Handlers + Zod validation | Must transition to Next.js API Route Handlers with modular services. |
| **Database** | SQLite + EF Core | PostgreSQL + Prisma ORM (Neon / Supabase) | SQLite local file storage cannot be used in serverless Vercel; transition to Prisma + PostgreSQL. |
| **Storage** | Local filesystem placeholder | Cloudflare R2 / Azure Blob Storage abstraction | Local disk writes are ephemeral in Vercel; presigned URLs and object storage required. |
| **Background Processing** | ASP.NET BackgroundService | Dedicated worker (Redis + BullMQ) outside Vercel | Long-running ZIP extraction cannot run in Vercel Functions (timeout limit); separate worker required. |
| **Testing** | xUnit (.NET) | Vitest + Playwright + TypeScript checks | Test suite to be migrated to Vitest and TypeScript. |

## 3. Reusable Assets & Preserved Logic
- **Domain Modeling & Specifications:** The domain entities (`Workspace`, `SourceArchive`, `FileItem`, `Category`, `FileClassification`, `ProcessingJob`, `ExportJob`, `ExportManifestItem`, `ExportLifecycle`, `CleanupAudit`) and enums defined in the PRD remain 100% applicable and will be directly translated into the Prisma Schema and TypeScript interfaces.
- **Workflow & Rules:** All safety rules (Zip-Slip prevention, quota checks, bounding text, AI untrusted data boundary, idempotent post-export cleanup) are retained and will be strictly implemented in TypeScript.
- **Documentation:** The PRD and implementation plans remain the source of truth for features and behavior.

## 4. Risks & Mitigations
- **Zip-Slip & Large Archive Processing:** Must be handled safely in Node.js using streaming (`yauzl` / `unzipper` / `archiver` with rigorous path traversal validation).
- **Vercel Timeout Limits:** Vercel functions cannot handle long-running ZIP extraction. Mitigated by using signed upload URLs and delegating processing to an independent background worker.
- **Database Connection Pooling:** Serverless functions can exhaust connection pools. Mitigated by using Prisma with Neon / Supabase serverless driver or pooled connection string.

---
*Audit concluded: Proceed to Phase 2 (Migration Plan).*
