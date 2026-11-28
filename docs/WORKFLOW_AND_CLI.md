# TidyFlow Workflows & CLI Build Plan

This file contains the key workflows and CLI agent instructions. The full product specification is in `PRD_TidyFlow.md`.

## Main workflow

```mermaid
flowchart TD
 A[Create workspace] --> B[Upload ZIP]
 B --> C[Validate archive]
 C --> D[Inventory and safely extract]
 D --> E[Extract bounded metadata and text]
 E --> F[AI suggests categories]
 F --> G[User review and corrections]
 G --> H[Browse or search]
 H --> I[Select category or files]
 I --> J[Preview export manifest]
 J --> K[Generate ZIP]
 K --> L[Download initiated]
 L --> M{Post-export choice}
 M --> N[Keep in active workspace]
 M --> O[Mark downloaded and archive]
 M --> P[Confirm cleanup working copies]
 O --> Q[Archived and recoverable]
 P --> R[Cleanup manifest items only]
 R --> S[Storage summary and audit]
```

## Post-export lifecycle

- Keep: no changes.
- Archive: files disappear from active category view, remain recoverable.
- Cleanup: requires explicit confirmation; applies only to exact manifest items; original ZIP is retained by default; derived text/index cleanup and audit record required.
- Do not claim browser download completion is verified. Track download initiated and user confirmation separately.

## CLI Agent prompt

See section 22 of `PRD_TidyFlow.md` for the full implementation prompt. Begin with environment/repository inspection and Phase 0 only.
