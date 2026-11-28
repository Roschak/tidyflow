# TidyFlow Stack Migration Plan

**Date:** 2026-11-28  
**Objective:** Incrementally align TidyFlow to the official production-ready, Vercel-compatible stack.

## 1. Technology Mapping

| Component | Previous (.NET 10) | Target (Vercel-Ready) | Rationale |
|---|---|---|---|
| **App Framework** | ASP.NET Core + Blazor Web | **Next.js 15+ (App Router) + React 19** | Native Vercel support, server-side rendering, API route handlers, React server components. |
| **Language** | C# 13 (.NET 10) | **TypeScript (Strict Mode)** | Full end-to-end type safety across UI, API, domain, and worker. |
| **Styling** | Razor CSS / Custom | **Tailwind CSS + Lucide Icons** | Accessible, responsive, modern SaaS design system. |
| **Database ORM** | EF Core 10.0 + SQLite | **Prisma ORM + PostgreSQL** | Compatible with serverless PostgreSQL (Neon / Supabase), connection pooling, declarative migrations. |
| **File Storage** | Local Disk Abstraction | **Cloudflare R2 / S3 StorageProvider** | Ephemeral-safe; presigned direct-to-R2 upload URLs bypass Vercel 4.5MB payload limit. Includes mock/in-memory provider for testing. |
| **Background Queue** | BackgroundService (in-process) | **BullMQ + Redis Worker** | Independent worker process outside Vercel Functions for unzipping, extraction, AI classification. |
| **AI Integration** | C# AI Abstraction | **TypeScript AIProvider + Zod Schema Validation** | Provider-independent (Mock, OpenAI, Anthropic, Gemini) with strict schema validation; treats file text as untrusted. |
| **Test Framework** | xUnit | **Vitest + Playwright** | Fast, modern ESM/TypeScript unit, integration, and security testing. |
| **Deployment** | Self-hosted Linux/Windows | **Vercel (Web/API) + Railway/Render (Worker) + Neon (DB) + R2 (Storage)** | Standard modern serverless architecture. |

## 2. Directory & Architecture Layout

```text
tidyflow/
├── src/
│   ├── app/                    # Next.js App Router (Pages, Layouts, Route Handlers)
│   │   ├── api/
│   │   │   ├── workspaces/     # Workspace CRUD & File queries
│   │   │   ├── uploads/        # Presigned upload URLs & intake webhook
│   │   │   ├── classifications/# Classification review & manual override
│   │   │   ├── exports/        # Export generation & download trigger
│   │   │   ├── cleanup/        # Post-export confirmation & cleanup
│   │   │   └── storage/        # Storage summary & audit log
│   │   ├── workspaces/         # Workspace views, inventory, review, export UI
│   │   ├── layout.tsx
│   │   └── page.tsx            # Dashboard / Landing
│   ├── components/             # Reusable UI components (Tailwind + Lucide)
│   ├── domain/                 # Domain types, entities, enums, Zod schemas
│   ├── lib/
│   │   ├── db.ts               # Prisma client singleton (serverless-friendly)
│   │   ├── env.ts              # Typed environment configuration
│   │   ├── storage/            # StorageProvider interface + R2/S3 & Mock implementations
│   │   ├── ai/                 # AIProvider interface + Mock & LLM implementations
│   │   ├── extraction/         # File extractors (txt, md, pdf, docx, csv, json, code)
│   │   ├── archive/            # Safe zip extraction, validation, zip-slip defense
│   │   ├── export/             # Export engine, manifest generation, ZIP builder
│   │   ├── cleanup/            # Post-export lifecycle service (Keep, Archive, Cleanup)
│   │   └── queue/              # BullMQ queue producer & job contracts
│   └── worker/                 # Standalone Background Worker
│       ├── index.ts            # Worker entrypoint (deployable on Railway/Render)
│       └── processors/         # IntakeProcessor, ExtractionProcessor, ClassificationProcessor
├── prisma/
│   └── schema.prisma           # PostgreSQL database schema & migrations
├── tests/
│   ├── unit/                   # Domain, extractor, storage, and AI unit tests
│   ├── integration/            # API route handlers & database tests
│   └── security/               # Zip-Slip, path traversal, decompression bomb tests
├── docs/                       # Architectural documents, PRD, guides
├── vercel.json                 # Vercel deployment configuration
├── .env.example                # Documented configuration template
├── package.json
├── tsconfig.json               # TypeScript strict configuration
└── vitest.config.ts            # Vitest configuration
```

## 3. Implementation Phases & Milestones

- **Phase 3 — Foundation**:
  - Setup Node.js project, TypeScript strict config (`tsconfig.json`), ESLint, Tailwind CSS.
  - Setup Next.js App Router.
  - Setup Prisma with PostgreSQL schema and initial client generation.
  - Create `.env.example` with documented environment variables.
  - Verify project builds and lints cleanly.

- **Phase 4 — Core Architecture**:
  - Implement Domain Models & Zod validation schemas.
  - Implement Storage abstraction (`StorageProvider` with Cloudflare R2 and Mock/Memory provider).
  - Implement AI abstraction (`AIProvider` with structured schema validation and offline Mock provider).
  - Implement Archive security engine (Zip-Slip defense, quota enforcement, file count limits).
  - Implement Background Queue contracts (`BullMQ` producer and consumer).

- **Phase 5 — Core Product Features**:
  - Workspaces CRUD & API handlers.
  - ZIP Upload with presigned URL / streaming intake.
  - Safe extraction & File Inventory builder.
  - Bounded Text Extraction (TXT, MD, PDF, DOCX, CSV, JSON, Code).
  - AI Classification with built-in categories & confidence scores.
  - Search engine (filename, category, tags, bounded text) with lifecycle awareness.
  - Export engine (manifest generation, ZIP creation from working copies).
  - Post-Export Lifecycle (Keep, Archive, Confirmed Cleanup with audit trail).
  - Modern, responsive Tailwind UI for all workflows.

- **Phase 6 — Testing & Verification**:
  - Unit tests for domain logic, extraction, and classification.
  - Security tests for Zip-Slip, decompression bombs, and untrusted prompt text.
  - Integration tests for API routes, database, and export manifests.
  - Zero-error verification on TypeScript check, linting, tests, and production build.

- **Phase 7 — Deployment & Documentation**:
  - Vercel configuration (`vercel.json`).
  - Worker deployment guide (Railway/Render).
  - Final migration report.
