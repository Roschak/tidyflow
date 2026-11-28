import { z } from "zod";
import { ExportLifecycleState, ExportType } from "./types";

export const CreateWorkspaceSchema = z.object({
  name: z.string().min(1, "Workspace name is required").max(100),
  description: z.string().max(500).optional(),
});

export const UpdateWorkspaceSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  description: z.string().max(500).optional(),
});

export const PresignedUploadRequestSchema = z.object({
  filename: z.string().min(1),
  fileSize: z.number().positive(),
  contentType: z.string().default("application/zip"),
});

export const ArchiveIntakeRequestSchema = z.object({
  storageKey: z.string().min(1),
  originalName: z.string().min(1),
  fileSize: z.number().positive(),
  fileHash: z.string().min(1),
});

export const ClassificationReviewSchema = z.object({
  categoryId: z.string().min(1),
  tags: z.array(z.string()).optional(),
  reviewed: z.boolean().default(true),
});

export const BulkClassificationReviewSchema = z.object({
  fileItemIds: z.array(z.string()).min(1),
  categoryId: z.string().min(1),
});

export const CreateExportSchema = z.object({
  name: z.string().min(1).max(100),
  exportType: z.nativeEnum(ExportType),
  categoryId: z.string().optional(),
  fileItemIds: z.array(z.string()).optional(),
  rootFolderName: z.string().max(100).optional(),
  preserveSubfolders: z.boolean().default(true),
});

export const PostExportActionSchema = z.object({
  action: z.enum(["KEEP", "ARCHIVE", "CLEANUP"]),
  confirmCleanup: z.boolean().optional(),
});

export const AIClassificationResultSchema = z.object({
  categoryId: z.string(),
  subcategory: z.string().optional(),
  tags: z.array(z.string()).default([]),
  confidence: z.number().min(0).max(1),
  reason: z.string().max(500).default(""),
  summary: z.string().max(500).default(""),
});

export type CreateWorkspaceInput = z.infer<typeof CreateWorkspaceSchema>;
export type UpdateWorkspaceInput = z.infer<typeof UpdateWorkspaceSchema>;
export type PresignedUploadRequest = z.infer<typeof PresignedUploadRequestSchema>;
export type ArchiveIntakeRequest = z.infer<typeof ArchiveIntakeRequestSchema>;
export type ClassificationReviewInput = z.infer<typeof ClassificationReviewSchema>;
export type BulkClassificationReviewInput = z.infer<typeof BulkClassificationReviewSchema>;
export type CreateExportInput = z.infer<typeof CreateExportSchema>;
export type PostExportActionInput = z.infer<typeof PostExportActionSchema>;
export type AIClassificationResult = z.infer<typeof AIClassificationResultSchema>;
