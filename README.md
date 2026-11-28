# TidyFlow

> Turn messy ZIP archives into organized, searchable, reviewable, and exportable workspaces—with a safe, explicit cleanup workflow after successful exports.

## Overview
TidyFlow is an AI-assisted file organization tool built on .NET 10 LTS and Blazor that helps users turn mixed ZIP archives into searchable, categorized, and exportable workspaces. It analyzes file metadata and supported document content, proposes categories and tags, gives users control to review the results, and creates clean ZIP exports. A deliberate post-export lifecycle lets users keep, archive, or clean up exported working copies while preserving original archives by default.

## Highlights
- **AI-assisted file classification**: Context-bounded extraction and category recommendations.
- **Reviewable categories and tags**: User maintains full control; AI never destructively classifies.
- **Searchable file library**: Search by filename, tags, category, and bounded extracted text.
- **Custom export configurations**: Custom root folder and ZIP names with exact preview.
- **Post-export lifecycle**: Keep, archive, or confirm cleanup of working copies while retaining original source archives.
- **Safety-first architecture**: Zip-slip prevention, quota enforcement, private storage outside web root, and zero execution of archive contents.

## Project Structure
```text
TidyFlow/
├── src/
│   ├── TidyFlow.Web/               # Blazor Web UI
│   ├── TidyFlow.Api/               # ASP.NET Core REST API
│   ├── TidyFlow.Application/       # Use cases, interfaces, business logic
│   ├── TidyFlow.Domain/            # Entities, enums, value objects
│   ├── TidyFlow.Infrastructure/    # Persistence (EF Core/SQLite), Storage, AI, Extraction
│   └── TidyFlow.Contracts/         # DTOs, request/response models
├── tests/
│   ├── TidyFlow.UnitTests/         # Domain & application unit tests
│   ├── TidyFlow.IntegrationTests/  # API & database integration tests
│   └── TidyFlow.SecurityTests/     # Zip-slip, traversal, and archive boundary tests
├── docs/                           # PRD and architecture documentation
├── scripts/                        # Automation and helper scripts
├── TidyFlow.slnx                   # Solution file (.NET 10)
└── README.md
```

## Getting Started

### Prerequisites
- .NET 10.0 SDK

### Build & Run Tests
```powershell
dotnet build
dotnet test
```

## Documentation
- Product Requirements Document: [docs/PRD_TidyFlow.md](docs/PRD_TidyFlow.md)
- Workflow and CLI Guidelines: [docs/WORKFLOW_AND_CLI.md](docs/WORKFLOW_AND_CLI.md)
- Implementation Plan: [docs/IMPLEMENTATION_PLAN.md](docs/IMPLEMENTATION_PLAN.md)
