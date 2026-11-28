export enum WorkspaceStatus {
  ACTIVE = "ACTIVE",
  ARCHIVED = "ARCHIVED",
  DELETED = "DELETED",
}

export enum ProcessingStatus {
  PENDING = "PENDING",
  PROCESSING = "PROCESSING",
  COMPLETED = "COMPLETED",
  FAILED = "FAILED",
}

export enum FileItemStatus {
  DISCOVERED = "DISCOVERED",
  EXTRACTED = "EXTRACTED",
  CLASSIFIED = "CLASSIFIED",
  ERROR = "ERROR",
}

export enum LifecycleState {
  ACTIVE = "ACTIVE",
  ARCHIVED = "ARCHIVED",
  REMOVED_FROM_ACTIVE_WORKSPACE = "REMOVED_FROM_ACTIVE_WORKSPACE",
}

export enum ExportLifecycleState {
  NOT_EXPORTED = "NOT_EXPORTED",
  EXPORT_GENERATED = "EXPORT_GENERATED",
  DOWNLOAD_INITIATED = "DOWNLOAD_INITIATED",
  USER_CONFIRMED_DOWNLOADED = "USER_CONFIRMED_DOWNLOADED",
  ARCHIVED = "ARCHIVED",
  CLEANUP_PENDING = "CLEANUP_PENDING",
  REMOVED_FROM_ACTIVE_WORKSPACE = "REMOVED_FROM_ACTIVE_WORKSPACE",
  CLEANUP_FAILED = "CLEANUP_FAILED",
}

export enum ExportType {
  CATEGORY = "CATEGORY",
  CATEGORY_WITH_SUBCATEGORIES = "CATEGORY_WITH_SUBCATEGORIES",
  SELECTED_FILES = "SELECTED_FILES",
  WORKSPACE = "WORKSPACE",
  COLLECTION = "COLLECTION",
}

export enum JobType {
  ARCHIVE_INTAKE = "ARCHIVE_INTAKE",
  TEXT_EXTRACTION = "TEXT_EXTRACTION",
  AI_CLASSIFICATION = "AI_CLASSIFICATION",
  EXPORT_GENERATION = "EXPORT_GENERATION",
  CLEANUP_WORKING_COPIES = "CLEANUP_WORKING_COPIES",
}

export interface SystemCategoryDefinition {
  name: string;
  slug: string;
  description: string;
  color: string;
}

export const SYSTEM_CATEGORIES: SystemCategoryDefinition[] = [
  {
    name: "Novel & Writing",
    slug: "novel-writing",
    description: "Fiction, drafts, novels, worldbuilding, scripts, character outlines",
    color: "#8B5CF6", // purple
  },
  {
    name: "Academic & Research",
    slug: "academic-research",
    description: "Papers, journal articles, assignments, citations, theses, scientific notes",
    color: "#3B82F6", // blue
  },
  {
    name: "Software & Development",
    slug: "software-development",
    description: "Source code, scripts, configurations, schemas, software docs, technical specs",
    color: "#10B981", // emerald
  },
  {
    name: "Business & Finance",
    slug: "business-finance",
    description: "Invoices, proposals, financial reports, business plans, tax, accounting",
    color: "#F59E0B", // amber
  },
  {
    name: "Learning & Education",
    slug: "learning-education",
    description: "Tutorials, study guides, course slides, lecture summaries, textbooks",
    color: "#06B6D4", // cyan
  },
  {
    name: "Personal Documents",
    slug: "personal-documents",
    description: "IDs, resumes, personal records, letters, certificates, private notes",
    color: "#EC4899", // pink
  },
  {
    name: "Media & Assets",
    slug: "media-assets",
    description: "Images, audio clips, video clips, graphic assets, icons, fonts",
    color: "#6366F1", // indigo
  },
  {
    name: "Uncategorized / Needs Review",
    slug: "uncategorized",
    description: "Low-confidence, ambiguous, or unclassified items requiring manual inspection",
    color: "#6B7280", // gray
  },
];
