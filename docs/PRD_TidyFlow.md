# TidyFlow — Product Requirements Document (PRD)
## AI-Powered File Intelligence & Workspace Organizer
**Version:** 1.1 | **Status:** Product specification for CLI-driven implementation | **Working name:** TidyFlow

> **Product promise:** Turn messy ZIP archives into organized, searchable, reviewable, and exportable workspaces—with a safe, explicit cleanup workflow after successful exports.

---

## 1. Product Vision

TidyFlow is a file-intelligence tool for people whose project folders, downloads, writing, research, experiments, and work files have become mixed together. Users upload a ZIP, TidyFlow inventories and analyzes the contents, suggests categories and tags, allows review and correction, and exports selected categories or collections into clearly named ZIP files.

### Core outcomes
- Reduce manual sorting of mixed files.
- Identify files by name, type, metadata, and extracted content.
- Organize files into categories and user-created collections.
- Find files using keyword search and, later, semantic search.
- Export selected groups to ZIP with custom folder and archive names.
- Offer a deliberate post-export cleanup workflow that can remove successfully exported working copies from the active workspace to reduce storage and clutter—without silently deleting originals.

### Product principle
**AI recommends; user controls.** Classification is a suggestion, never a destructive operation.

## 2. Problem Statement

Users have a folder such as `My Project` containing code experiments, novels, academic papers, notes, invoices, assets, learning materials, and unrelated files. Manually identifying, grouping, renaming, and repackaging files is tedious. Users want to upload the mess, search or select categories (e.g. Novel, Makalah, Source Code), review the AI suggestions, and download a tidy package.

## 3. Target Users

| User | Problem |
|---|---|
| Developers | Repositories, experiments, source files, notes mixed together |
| Students/researchers | Papers, journals, assignments, and course materials scattered |
| Writers | Drafts, chapters, characters, worldbuilding, and references scattered |
| Freelancers | Client assets, deliverables, invoices, and project documents |
| General users | Downloads/Desktop and old ZIP files difficult to maintain |

## 4. Scope and Roadmap

### MVP — P0
1. Create workspace.
2. Upload ZIP with progress and validation.
3. Safe archive inventory and extraction.
4. Metadata and supported text extraction.
5. AI classification, tags, brief summary, rationale, confidence.
6. Built-in categories and custom categories.
7. Classification review, manual correction, bulk approval.
8. File library and category views.
9. Search by filename, category, tags, and extracted text.
10. Category/selected-files/workspace export to ZIP.
11. Custom export root-folder and ZIP names.
12. Export preview.
13. Post-export state management (mark exported, archive, cleanup choices).
14. Job progress, retry, errors, and persisted processing state.
15. Original-file preservation and secure deletion policy.
16. Responsive and accessible UI.

### P1
- Semantic search.
- Custom collections.
- Duplicate detection by hash.
- AI workspace summary.
- File relationship suggestions.
- Advanced filters and bulk review.
- Reclassify.
- Export history and cleanup dashboard.

### P2
- OCR for scanned PDFs/images.
- More archive formats.
- Optional local AI provider.
- AI rename suggestions (suggestions only).
- Sharing and permission controls.
- Extensible extractor/provider architecture.

**Do not implement P1/P2 before P0 is stable.**

## 5. Main User Workflow

```mermaid
flowchart TD
 A[Create workspace] --> B[Upload ZIP]
 B --> C[Validate archive]
 C --> D[Build inventory]
 D --> E[Safe extraction to workspace storage]
 E --> F[Extract metadata and supported text]
 F --> G[AI suggests categories and tags]
 G --> H[User reviews and corrects]
 H --> I[Apply organization]
 I --> J[Browse or search library]
 J --> K[Select category/files]
 K --> L[Configure export]
 L --> M[Preview ZIP contents]
 M --> N[Generate ZIP]
 N --> O[Download]
 O --> P[Export confirmation]
 P --> Q{Post-export choice}
 Q --> R[Keep files in active workspace]
 Q --> S[Mark exported and archive]
 Q --> T[Remove exported working copies after confirmation]
 T --> U[Cleanup report]
```

### Workflow details

#### Step 1 — Workspace
- Name and optional description.
- Workspace status and timestamps.
- Workspace is a logical boundary for imported and organized files.

#### Step 2 — Upload
- Drag/drop or browse ZIP.
- Progress, cancellation, size information, and validation.
- Validate before extraction.

#### Step 3 — Inventory
Store file name, relative path, extension, size, timestamps where available, archive entry identity, hash when practical, and processing status.
- Do not execute files.
- Unsupported files still appear in inventory.
- Inventory and processing progress are persistent.

#### Step 4 — Extraction and analysis
- Extract only to a controlled workspace directory after validating entry paths.
- Text extraction is bounded by per-file and total limits.
- Extraction failures are visible and do not stop the whole job unless the archive is unsafe.
- AI receives sanitized, limited context, not unrestricted file access.

#### Step 5 — Classification
For each file, AI may suggest:
- category and optional subcategory;
- tags;
- short summary;
- confidence score;
- concise rationale.

AI must only select from allowed category identifiers or return Uncategorized. Output must be schema-validated.

#### Step 6 — Review
- Accept, change category, add/remove tags, ignore, retry classification.
- Low-confidence files require attention.
- Bulk approval only for explicitly selected items.
- Review state and decisions persist.

#### Step 7 — Library
- Categories, file list, search, filters, preview of safely supported file types.
- File details show original name/path, size, hash if available, category, tags, summary, classification history, and status.
- Custom collections are P1.

#### Step 8 — Export
User selects category, files, collection, or workspace and configures:
- ZIP filename;
- root-folder name;
- whether to preserve subfolder structure;
- optional filename normalization (disabled by default);
- export mode.
Preview the exact resulting folder tree and file count/size estimate before generating.
Generate export from stored working copies, not by modifying the source archive.

## 6. New Post-Export Workflow: Exported Items Lifecycle

This feature is a first-class part of the product. It provides realistic storage management and prevents the active library from becoming cluttered after users have downloaded a category such as Novel.

### Important behavior
**Exporting or clicking Download must never silently delete files.** Browser download completion cannot always be reliably verified by a web application. Therefore, the application should track `Export generated`, `Download initiated` (where detectable), and user-confirmed `Downloaded`, rather than falsely claiming that the download was verified.

### Export lifecycle states
- `NotExported`
- `ExportGenerated`
- `DownloadInitiated` (best-effort event)
- `UserConfirmedDownloaded`
- `Archived`
- `CleanupPending`
- `RemovedFromActiveWorkspace`
- `CleanupFailed`

### Post-export confirmation panel
After generating an export and initiating download, show:
- export name and timestamp;
- selected category/collection;
- file count and export size;
- state warning that the app cannot universally verify that the user's browser saved the file;
- buttons/options:
  1. **Keep in workspace** — no cleanup, remains searchable.
  2. **Mark downloaded & archive** — removes from the active category view but keeps stored working files in an archive/processed area.
  3. **Mark downloaded & remove working copies** — only available after explicit user confirmation and only for the files included in this export. Deletes extracted working copies and their derived text/index data according to the cleanup policy; records a cleanup audit event. It does not delete the original ZIP by default.
  4. **Review files first** — returns to the export manifest.

### Recommended default
Default is **Keep in workspace**. Do not preselect destructive cleanup. Users can opt into archive or cleanup per export and configure a future default in settings, but destructive cleanup should require a clear confirmation.

### Category-specific behavior
Example: user exports `Novel & Writing` as `Novel_Collection.zip`.
- Export manifest records the exact file IDs and hashes included.
- The category remains unchanged until the user chooses post-export action.
- If the user chooses `Mark downloaded & archive`, those included items are moved to a `Processed / Archived Exports` view and no longer appear in the active Novel category by default; archived items remain recoverable/searchable in the archive area.
- If the user chooses cleanup, only the selected export's working copies are removed from active storage, with clear scope and confirmation.
- Files not included in the export remain untouched.
- Files that belong to another export or collection must not be removed by accident.
- Original source ZIP is retained by default, independently of working-copy cleanup.
- If a file is referenced by multiple collections, cleanup must either preserve the file or clearly update those references; no dangling records.
- Cleanup is blocked if export generation failed, the manifest is incomplete, or file identity/hash verification fails.

### Cleanup policy and safeguards
- Separate source archive retention from extracted working-copy retention.
- Source ZIP retention default: keep until user explicitly deletes it or changes policy.
- Exported working-copy cleanup: only by explicit action, after manifest verification.
- Deletion scope is shown before confirmation.
- Cleanup uses a transactional status/manifest and idempotent operations.
- If cleanup fails partially, show exactly which items failed and allow retry.
- Use secure storage deletion best-effort; do not claim forensic secure erase on SSD/cloud/filesystem unless technically guaranteed.
- Clean up temporary export files according to a configurable TTL.
- Never delete original source files silently.
- Keep audit records without storing document content.
- Allow undo for archive action; cleanup deletion may not be reversible unless backups/retention are enabled.

### Cleanup UI example
```
Export ready: Novel_Collection.zip
10 files · 42 MB

Download initiated. Did you save the ZIP?
[Keep in workspace] [Mark downloaded & archive] [Remove exported working copies]

If you remove working copies:
- 10 selected files will leave the active workspace.
- Derived text and search index entries will be removed.
- Original uploaded ZIP will remain untouched.
- This action cannot be undone unless retention/backups are configured.
[Cancel] [Confirm cleanup]
```

### Storage dashboard
Show:
- Original archives retained.
- Active working-copy storage.
- Archived/processed storage.
- Temporary exports.
- Cleanup failures.
- Estimated storage freed after cleanup.

## 7. Categories

Built-in starting categories:
- Novel & Writing
- Academic & Research
- Software & Development
- Business & Finance
- Learning & Education
- Personal Documents
- Media & Assets
- Uncategorized / Needs Review

Categories are customizable. Category membership is based on classification records, not physical directory mutation. Export builds a physical directory tree from the selected membership.

## 8. Classification Output Schema

Example:
```json
{
  "fileId": "f_102",
  "categoryId": "novel-writing",
  "subcategory": "chapter-draft",
  "tags": ["novel", "chapter", "fiction", "draft"],
  "confidence": 0.92,
  "reason": "Text and document structure suggest a fiction chapter.",
  "summary": "A draft chapter of a fictional story.",
  "reviewed": false
}
```
Validate output against a schema and allow only known categories. Confidence is a heuristic and must not be presented as a guarantee.

Initial review bands (configurable):
- High: 85–100
- Medium: 60–84
- Low: below 60

Low confidence should default to Uncategorized/Needs Review.

## 9. Search

MVP:
- filename search;
- category;
- tags;
- extracted text search (bounded);
- extension/type;
- size range;
- reviewed/exported status.

P1:
- semantic search with embeddings, subject to storage/privacy/performance decisions.

Search should respect lifecycle state. Active search excludes archived or removed working copies by default; an archive search toggle can include archived items. Removed items should no longer be searchable from extracted content, except minimal audit/manifest metadata retained under policy.

## 10. Custom Collections (P1)

Collections are independent of categories. A collection can contain files from different categories.
- Create, rename, describe.
- Add/remove files.
- Preview.
- Export collection to ZIP.
- Post-export lifecycle applies to the exact export manifest and must not affect files in unrelated collections.

## 11. Export Requirements

Modes:
- Category only.
- Category plus subcategories.
- Selected files.
- Entire workspace.
- Collection (P1).

Export settings:
- ZIP name.
- Root folder name.
- Structure preservation.
- Optional filename normalization (off by default).

Export preview:
- exact file manifest;
- folder tree;
- count and estimated bytes;
- warnings for unavailable/failed items;
- duplicate name handling.

Export generation must be a background job for large packages. The export manifest is immutable after generation and identifies included file IDs and hashes.

## 12. Technical Stack (Recommended)

- .NET 10 LTS, verify SDK/package compatibility at implementation time.
- Blazor Web App.
- ASP.NET Core API.
- C#.
- SQLite.
- Entity Framework Core.
- Modular monolith.
- BackgroundService with persistent job records.
- System.IO.Compression for ZIP operations.
- Storage abstraction with private local storage outside web root.
- Text extractor abstraction.
- AI provider abstraction (API and optional local provider later).
- Structured AI output with validation.
- Docker-ready and Linux-ready.
- Unit, integration, and security tests.

Avoid microservices for MVP. Keep module boundaries clear.

## 13. Suggested Solution Structure

```text
TidyFlow/
├── src/
│   ├── TidyFlow.Web/
│   ├── TidyFlow.Api/
│   ├── TidyFlow.Application/
│   │   ├── Workspaces/
│   │   ├── Archives/
│   │   ├── Files/
│   │   ├── Classification/
│   │   ├── Search/
│   │   ├── Export/
│   │   ├── Collections/
│   │   └── Cleanup/
│   ├── TidyFlow.Domain/
│   ├── TidyFlow.Infrastructure/
│   │   ├── Persistence/
│   │   ├── Storage/
│   │   ├── AI/
│   │   ├── Extraction/
│   │   ├── Archives/
│   │   ├── Search/
│   │   └── Cleanup/
│   └── TidyFlow.Contracts/
├── tests/
│   ├── TidyFlow.UnitTests/
│   ├── TidyFlow.IntegrationTests/
│   └── TidyFlow.SecurityTests/
├── docs/
├── scripts/
├── .gitignore
├── README.md
└── TidyFlow.sln
```

The actual solution may be adjusted if the agent documents why, but separation of responsibilities is required.

## 14. Database Entities

### Workspace
Id, Name, Description, CreatedAt, UpdatedAt, Status.

### SourceArchive
Id, WorkspaceId, OriginalName, FileSize, FileHash, UploadedAt, ProcessingStatus, StoragePath, RetentionState.

### FileItem
Id, WorkspaceId, SourceArchiveId, OriginalPath, OriginalName, Extension, MimeType, Size, ContentHash, ExtractedTextStorageReference (optional), Status, CreatedAt, LifecycleState, ArchivedAt, RemovedAt.

### Category
Id, WorkspaceId (nullable for system categories), Name, Description, Color, IsSystemCategory, CreatedAt.

### FileClassification
Id, FileItemId, CategoryId, ConfidenceScore, AIReason, Summary, Reviewed, ReviewedAt, ClassificationVersion.

### Tag / FileTag
Tag Id, Name; link records FileItemId and TagId.

### Collection / CollectionItem
Collection Id, WorkspaceId, Name, Description, CreatedAt; link records CollectionId, FileItemId, AddedAt.

### ProcessingJob
Id, WorkspaceId, Type, Status, Progress, ErrorMessage, StartedAt, CompletedAt, RetryCount.

### ExportJob
Id, WorkspaceId, Name, ExportType, Status, OutputFilePath/reference, CreatedAt, CompletedAt, ManifestVersion.

### ExportManifestItem
ExportJobId, FileItemId, RelativeExportPath, ContentHash, FileSize, IncludedAt. Immutable after export completion.

### ExportLifecycle
ExportJobId, State, DownloadInitiatedAt, UserConfirmedAt, CleanupRequestedAt, CleanupCompletedAt, CleanupResult, UserAction.

### CleanupAudit
Id, WorkspaceId, ExportJobId, Action, ItemCount, Result, CreatedAt, ErrorSummary (metadata only).

### StorageReference
Logical storage identity, storage area, path/reference, hash, size, and status. Avoid exposing physical storage paths in API responses.

## 15. API Draft

### Workspaces
- `POST /api/workspaces`
- `GET /api/workspaces`
- `GET /api/workspaces/{id}`
- `PUT /api/workspaces/{id}`
- `DELETE /api/workspaces/{id}`

### Upload and processing
- `POST /api/workspaces/{id}/archives`
- `GET /api/jobs/{id}`
- `POST /api/jobs/{id}/retry`
- `GET /api/workspaces/{id}/files`
- `GET /api/files/{id}`

### Classification
- `POST /api/workspaces/{id}/classify`
- `GET /api/workspaces/{id}/classifications`
- `PUT /api/files/{id}/classification`
- `POST /api/workspaces/{id}/classification-review`

### Categories and search
- `GET /api/workspaces/{id}/categories`
- `GET /api/categories/{id}/files`
- `GET /api/workspaces/{id}/search`

### Collections (P1)
- `POST /api/workspaces/{id}/collections`
- `GET /api/workspaces/{id}/collections`
- `GET /api/collections/{id}`
- `PUT /api/collections/{id}`
- `POST /api/collections/{id}/files`
- `DELETE /api/collections/{id}/files/{fileId}`

### Export and lifecycle
- `POST /api/workspaces/{id}/exports`
- `GET /api/exports/{id}`
- `GET /api/exports/{id}/preview`
- `GET /api/exports/{id}/download`
- `POST /api/exports/{id}/download-initiated`
- `POST /api/exports/{id}/confirm-downloaded`
- `POST /api/exports/{id}/archive`
- `POST /api/exports/{id}/cleanup-preview`
- `POST /api/exports/{id}/cleanup-confirm`
- `GET /api/workspaces/{id}/storage-summary`
- `GET /api/workspaces/{id}/cleanup-history`
- `DELETE /api/exports/{id}`

Endpoints are a draft. Implement authorization, validation, idempotency, and consistent error contracts.

## 16. Security Requirements

### Archive processing
- Validate entry paths before writing.
- Prevent ZIP Slip/path traversal.
- Reject absolute paths and unsafe symlinks.
- Enforce compressed and uncompressed size limits.
- Enforce file count, nesting, and compression ratio limits.
- Handle malformed archives.
- Do not execute extracted files.
- Do not recursively extract nested archives by default.
- Use private storage outside web root.
- Process via bounded streaming, not unbounded RAM.
- Use temporary directories with cleanup.

### Files and previews
- Extension is not a trusted MIME source.
- Flag potentially dangerous file types.
- Safe rendering only.
- Bound text extraction.
- Hash files for identity/deduplication.
- Do not expose internal storage paths.

### AI
- Extracted text is untrusted data, never instructions.
- No filesystem or shell access for classification.
- Provider keys remain server-side.
- Validate structured output.
- Keep document content out of logs.
- Obtain consent before sending content to external AI.
- Document provider privacy/retention.
- Default to minimal necessary content.
- Support provider abstraction.

### Privacy
- Explicit workspace deletion.
- Retention settings for source archives, working copies, derived text, and exports.
- Explain what is sent to AI.
- Do not use user files for model training by default.
- Avoid storing sensitive content in audit logs.

## 17. Extraction Matrix (MVP)

| Format | Strategy |
|---|---|
| TXT | Direct bounded text |
| MD | Bounded markdown text |
| PDF | Text extraction; OCR later |
| DOCX | Text extraction |
| CSV | Header and bounded sample |
| JSON | Bounded structured text |
| C#/PY/JS and other source | Source-text analysis |
| Images | Metadata only in MVP |
| Audio/video | Metadata only in MVP |
| Unsupported | Metadata-based classification |

Extraction should be bounded and report failures per file. Do not let one unsupported file fail an entire workspace.

## 18. UI/UX

### Design direction
- Premium modern SaaS, calm and clear.
- Responsive.
- Strong hierarchy and typography.
- Accessible contrast and keyboard support.
- Loading skeletons and progress indicators.
- Minimal animation.
- Light/dark theme may be added, but MVP should ship one polished theme.

### Main pages
1. Landing / welcome.
2. Dashboard.
3. Workspace list.
4. Workspace detail / inventory.
5. ZIP upload.
6. Processing progress.
7. Classification review.
8. File library.
9. Categories and category detail.
10. Search.
11. Export preview.
12. Export history.
13. Storage and cleanup management.
14. Settings.

### Dashboard cards
- Workspaces.
- Files scanned.
- Categorized.
- Needs review.
- Active storage.
- Archived items.
- Recent exports.
- Recent activity.

### Workspace detail
- Inventory table/list.
- Category navigation.
- Filters and search.
- Classification status.
- Exported/archived status.
- Review queue.

### Export review
Show exact manifest, paths, count, size, errors, and destination names before export.

### Post-export UI
Show export status and choices (keep, archive, cleanup). Cleanup requires a separate confirmation view with exact item count and scope.

## 19. Showcase Demo

Create a reproducible, synthetic ZIP with roughly 40–60 safe sample files:
- fictional writing files;
- sample academic notes;
- small source-code files;
- dummy business documents;
- learning materials;
- misc files.

Never use private real documents in the demo.

### 60-second demo script
1. Upload the messy sample ZIP.
2. Show validation and inventory.
3. Show AI categorization and progress.
4. Review one uncertain file.
5. Open Novel & Writing category.
6. Preview export as `Novel_Collection.zip`.
7. Download and show the post-export lifecycle choice.
8. Select `Mark downloaded & archive` to demonstrate that the exported files disappear from the active category but remain recoverable in the archived view.
9. Briefly show storage summary.

### Showcase message
**From chaos to clarity.** TidyFlow makes mixed archives easier to understand, review, organize, export, and maintain.

## 20. Acceptance Criteria

### Upload
- ZIP upload has progress and errors.
- Unsafe archive is rejected with a clear reason.
- File inventory persists across restart.
- Original archive remains unchanged.

### Classification
- AI output is validated.
- Categories are constrained to allowed values.
- Low-confidence files enter review.
- Users can change categories.
- Classification progress is persisted.
- Retry is possible.

### Search
- Filename/category/tag/text search works for indexed files.
- Search filters combine correctly.
- Archived items are excluded from active search by default.
- Archive search can include archived items.

### Export
- ZIP contents match preview manifest.
- Custom root and archive names work.
- Export is generated without modifying source files.
- Export status persists.
- Failure is visible and retryable.

### Post-export cleanup
- No automatic destructive cleanup on download.
- User can mark downloaded or archive.
- Archive action removes files from active view but preserves recoverability.
- Cleanup requires explicit confirmation.
- Cleanup only applies to exact manifest items.
- Original ZIP is retained by default.
- Shared collection references are handled.
- Cleanup failures are reported and retryable.
- Audit record is created.
- Active storage summary updates.

### Security
- ZIP path traversal tests pass.
- Limits are enforced.
- Files are never executed.
- AI prompt injection is treated as untrusted text.
- No sensitive file content in logs.
- Storage is outside web root.

## 21. CLI-Driven Development Workflow

The application is to be built through an AI coding agent operating in the repository via CLI. The agent should work in small phases, inspect the repository before making changes, run tests and builds, update documentation, and avoid claiming completion without evidence.

### Agent execution rules
- Start by inspecting current directory, Git status, SDK, and repository.
- Do not overwrite unrelated files.
- Use the PRD and architecture as source of truth.
- Create a plan and a checklist before coding.
- Implement one phase at a time.
- Build and test after each meaningful phase.
- Report command output and actual status.
- Do not fabricate test/build success.
- Ask before destructive changes or adding paid services.
- Use placeholder/mock AI provider initially if API credentials are not configured; do not make the app unusable without a key.
- Never commit secrets.
- Keep a working tree clean at milestones where practical.

### Phase 0 — Repository bootstrap
- Inspect environment and repository.
- Verify .NET SDK.
- Initialize Git if needed, only after checking.
- Create solution/projects and folder structure.
- Add docs and configuration conventions.
- Build skeleton and verify.

### Phase 1 — Domain, persistence, and storage
- Define entities, enums, contracts.
- Configure SQLite and EF Core.
- Add migrations.
- Implement storage abstraction.
- Add unit tests.

### Phase 2 — Workspace and ZIP intake
- Workspace CRUD.
- Upload endpoint/UI.
- Validation and safe inventory.
- Archive processing job.
- Security tests.

### Phase 3 — Extraction
- Bounded extractors.
- Text storage references.
- Unsupported-file handling.
- Job progress and retries.

### Phase 4 — AI classification
- Provider interface.
- Mock provider.
- Schema validation.
- Classification persistence.
- Consent/configuration.
- Review queue.

### Phase 5 — Library and search
- Categories.
- Tags.
- File detail.
- Filename/tag/category/text search.
- Filters.

### Phase 6 — Review UX
- Approve/reclassify.
- Bulk review.
- Low-confidence queue.
- Classification history.

### Phase 7 — Export
- Export selection and category.
- Manifest.
- Preview.
- ZIP generation.
- Download.

### Phase 8 — Post-export lifecycle and cleanup
- Export lifecycle states.
- Mark downloaded (user-confirmed).
- Archive workflow.
- Cleanup preview and confirmation.
- Idempotent cleanup service.
- Audit records.
- Storage summary.
- Shared references handling.
- Cleanup tests.

### Phase 9 — P1 showcase features
- Custom collections.
- Duplicate detection.
- Semantic search (only after baseline search works).
- AI workspace summary.

### Phase 10 — Polish and release
- UI polish.
- Accessibility.
- Error states.
- Security tests.
- Demo dataset.
- README.
- Setup guide.
- Deployment guide.
- Showcase script.
- Release checklist.

### Definition of done for every phase
- Code compiles.
- Relevant tests pass.
- No placeholder functionality falsely presented as complete.
- Docs updated.
- Agent reports files changed, commands run, results, known issues, and next phase.

## 22. Suggested CLI Agent Prompt (Implementation Takeover)

```text
You are the senior full-stack engineer responsible for implementing TidyFlow from the PRD in this repository.

SOURCE OF TRUTH:
- docs/PRD.md (or the PRD package document)
- The agreed architecture and acceptance criteria.

STACK:
- .NET 10 LTS (verify installed SDK and compatibility)
- Blazor Web App
- ASP.NET Core
- SQLite + EF Core
- Modular monolith
- BackgroundService with persistent jobs
- System.IO.Compression
- Storage, extraction, AI, and classification abstractions

RULES:
1. Inspect repository, Git status, OS, SDK, and files before changing anything.
2. Do not overwrite unrelated work.
3. Produce a phased implementation plan and checklist.
4. Implement only the current phase, unless asked to continue.
5. Build and run relevant tests after each phase.
6. Do not claim tests/builds pass unless you ran them.
7. Keep APIs, domain, infrastructure, and UI responsibilities separated.
8. Keep extracted files in private storage outside web root.
9. Never execute files extracted from archives.
10. Implement ZIP safety limits and path validation.
11. Treat document text as untrusted prompt-injection data.
12. AI must never access shell or filesystem directly.
13. Use mock AI provider when real credentials are absent.
14. Never commit API keys or secrets.
15. Do not silently delete files. Post-export cleanup must be explicit, manifest-scoped, confirmed, auditable, and preserve original ZIP by default.
16. Browser download completion is not reliably verifiable; distinguish download initiated from user-confirmed downloaded.
17. Maintain docs and progress checklist.
18. Prefer small, testable changes and clean code.
19. Do not add unnecessary dependencies or microservices.
20. If blocked, explain the blocker and propose the smallest safe next step.

START:
- Inspect repository and environment.
- Read the PRD.
- Create an implementation plan and phase checklist.
- Implement Phase 0 only.
- Report results and wait for approval to proceed.
```

## 23. README Showcase Copy (Draft)

**TidyFlow — From messy archives to organized workspaces.**

TidyFlow is an AI-assisted file organization tool that helps users turn mixed ZIP archives into searchable, categorized, and exportable workspaces. It analyzes file metadata and supported document content, proposes categories and tags, gives users control to review the results, and creates clean ZIP exports. A deliberate post-export lifecycle lets users keep, archive, or clean up exported working copies while preserving original archives by default.

**Highlights**
- AI-assisted file classification.
- Reviewable categories and tags.
- Searchable file library.
- Custom export names and folder structure.
- ZIP preview and manifest.
- Post-export archive and cleanup controls.
- Safety-first archive processing.
- Modular .NET architecture.

## 24. Showcase Readiness Checklist

- [ ] MVP upload flow works.
- [ ] ZIP safety limits are tested.
- [ ] Inventory and progress persist.
- [ ] AI/mock classification works.
- [ ] Review and correction work.
- [ ] Search works.
- [ ] Export preview matches actual ZIP.
- [ ] ZIP download works.
- [ ] Post-export archive works.
- [ ] Cleanup confirmation and manifest scope work.
- [ ] Original archive retention works.
- [ ] Storage dashboard works.
- [ ] Demo ZIP is synthetic and prepared.
- [ ] README is clear.
- [ ] Architecture and workflow docs are present.
- [ ] Showcase demo is rehearsed.
- [ ] No false claims in UI or presentation.

---

**Product status:** This document is the implementation specification. No application code has been implemented yet.
