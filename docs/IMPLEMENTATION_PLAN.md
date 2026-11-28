# TidyFlow Phased Implementation Plan & Checklist

Based on PRD v1.1 Section 21 & Section 22.

## Implementation Phases

- [x] **Phase 0 — Repository Bootstrap & Architecture Skeleton**
  - [x] Inspect environment (.NET 10.0.401 SDK, Windows).
  - [x] Initialize Git repository and `.gitignore`.
  - [x] Create modular solution structure (`Domain`, `Contracts`, `Application`, `Infrastructure`, `Api`, `Web`).
  - [x] Create test projects (`UnitTests`, `IntegrationTests`, `SecurityTests`).
  - [x] Establish project dependencies and directory conventions.
  - [x] Verify skeleton compilation and initial test execution.
  - [x] Document implementation roadmap.

- [ ] **Phase 1 — Domain, Persistence, and Storage**
  - [ ] Domain entities: `Workspace`, `SourceArchive`, `FileItem`, `Category`, `FileClassification`, `Tag`, `FileTag`, `ProcessingJob`, `ExportJob`, `ExportManifestItem`, `ExportLifecycle`, `CleanupAudit`, `StorageReference`.
  - [ ] Enums: `WorkspaceStatus`, `ProcessingStatus`, `LifecycleState`, `ExportLifecycleState`, `JobType`.
  - [ ] EF Core + SQLite DbContext configuration and initial migration.
  - [ ] Storage abstraction (`IStorageService`) with safe storage path outside web root.
  - [ ] Repository interfaces and implementations.
  - [ ] Domain & storage unit tests.

- [ ] **Phase 2 — Workspace and ZIP Intake**
  - [ ] Workspace CRUD operations and API endpoints.
  - [ ] ZIP upload endpoint with size validation.
  - [ ] Archive safety validator:
    - Zip-Slip path traversal prevention.
    - File count and max uncompressed size limits.
    - Compression ratio limit (anti-zip bomb).
  - [ ] Safe archive inventory builder (extract entry metadata without executing).
  - [ ] Background job tracking (`ProcessingJob`).
  - [ ] Security tests for malicious/zip-slip archives.

- [ ] **Phase 3 — Bounded Text & Metadata Extraction**
  - [ ] Extraction abstractions (`ITextExtractor`).
  - [ ] Extractors: TXT, MD, CSV, JSON, Source Code (C#, Python, JS, etc.), PDF, DOCX.
  - [ ] Extraction safety bounds (per-file max size, total bytes limit).
  - [ ] Error isolation (corrupted files don't fail the whole archive).
  - [ ] Unit & integration tests for extractors.

- [ ] **Phase 4 — AI Classification & Mock Provider**
  - [ ] AI provider abstraction (`IAIClassificationService`).
  - [ ] Mock AI provider for local offline operation without API keys.
  - [ ] External LLM provider implementation with schema-validated JSON output.
  - [ ] Prompt construction treating file text as untrusted data.
  - [ ] Built-in categories seeding (`Novel & Writing`, `Academic & Research`, `Software & Development`, etc.).
  - [ ] Classification review queue and confidence scoring.
  - [ ] Unit tests for classification parsing and schema validation.

- [ ] **Phase 5 — File Library, Categories, & Search**
  - [ ] Category listing and file counts.
  - [ ] File library query service with pagination and status filters.
  - [ ] Multi-criteria search (filename, extension, category, tags, extracted text).
  - [ ] Search respects lifecycle states (excludes archived/removed files by default).
  - [ ] Integration tests for library queries and search filters.

- [ ] **Phase 6 — Classification Review UX & Bulk Management**
  - [ ] Review endpoints: accept suggestion, change category, add/remove tags.
  - [ ] Bulk review actions for explicitly selected items.
  - [ ] Low-confidence queue filtering.
  - [ ] Classification audit history.

- [ ] **Phase 7 — Export Engine & Manifest**
  - [ ] Export selection modes (category, selected files, full workspace).
  - [ ] Export preview builder (folder tree, file count, estimated size).
  - [ ] Export ZIP generator (creates clean archive from working copies without touching original source archive).
  - [ ] Export manifest generation (immutable record of included file IDs and hashes).
  - [ ] Download endpoints with state tracking (`ExportGenerated`, `DownloadInitiated`).

- [ ] **Phase 8 — Post-Export Lifecycle & Confirmed Cleanup**
  - [ ] Post-export lifecycle transitions:
    - `Keep in workspace`
    - `Mark downloaded & archive` (hides from active view, recoverable)
    - `Confirm cleanup working copies` (explicit user confirmation required)
  - [ ] Manifest-scoped cleanup: removes working copies and derived text/indices for exact manifest items only.
  - [ ] Safeguard: Original source ZIP is never deleted by working-copy cleanup.
  - [ ] Cleanup audit log recording.
  - [ ] Storage dashboard API (active storage, archived storage, reclaimed storage).
  - [ ] Comprehensive unit and integration tests for lifecycle transitions.

- [ ] **Phase 9 — Blazor Web UI Implementation**
  - [ ] Clean, accessible, modern SaaS layout.
  - [ ] Dashboard: workspace cards, storage metrics, recent jobs.
  - [ ] Workspace detail: upload modal with progress, inventory table.
  - [ ] Classification review interface with confidence badges.
  - [ ] File library and search view.
  - [ ] Export wizard with tree preview.
  - [ ] Post-export lifecycle action modal (Keep / Archive / Confirmed Cleanup).
  - [ ] Storage summary dashboard.

- [ ] **Phase 10 — Polish, Security Hardening, & Demo Dataset**
  - [ ] Synthetic safe demo ZIP package (40-60 sample files across categories).
  - [ ] End-to-end testing of 60-second showcase script.
  - [ ] Security audit: zip slip, path traversal, prompt injection boundary.
  - [ ] Final release readiness checklist verification.
