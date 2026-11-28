import { prisma } from "../db";
import { getStorageProvider } from "../storage";
import { ExportLifecycleState, LifecycleState } from "@/domain/types";

export interface PostExportActionOptions {
  exportJobId: string;
  workspaceId: string;
  action: "KEEP" | "ARCHIVE" | "CLEANUP";
  confirmed?: boolean;
}

export class CleanupLifecycleService {
  /**
   * Executes post-export state transition.
   * A: KEEP - No changes.
   * B: ARCHIVE - Mark files archived; hides from active category view; recoverable in archive area.
   * C: CLEANUP - Strictly confirmed; removes extracted working copies and derived text for EXACT manifest items only. Original ZIP is preserved.
   */
  static async handlePostExportAction(options: PostExportActionOptions): Promise<{ success: boolean; action: string; affectedCount: number }> {
    const { exportJobId, workspaceId, action, confirmed = false } = options;

    const exportJob = await prisma.exportJob.findUnique({
      where: { id: exportJobId },
      include: {
        manifestItems: { include: { fileItem: true } },
        lifecycle: true,
      },
    });

    if (!exportJob) throw new Error(`Export job ${exportJobId} not found`);

    const manifestFileIds = exportJob.manifestItems.map((m) => m.fileItemId);

    // 1. KEEP IN ACTIVE WORKSPACE
    if (action === "KEEP") {
      await prisma.exportLifecycle.update({
        where: { exportJobId },
        data: {
          userAction: "KEEP",
          userConfirmedAt: new Date(),
        },
      });
      return { success: true, action: "KEEP", affectedCount: manifestFileIds.length };
    }

    // 2. MARK DOWNLOADED & ARCHIVE
    if (action === "ARCHIVE") {
      await prisma.$transaction([
        // Update files to ARCHIVED
        prisma.fileItem.updateMany({
          where: {
            id: { in: manifestFileIds },
            workspaceId,
          },
          data: {
            lifecycleState: LifecycleState.ARCHIVED,
            archivedAt: new Date(),
          },
        }),
        // Update lifecycle state
        prisma.exportLifecycle.update({
          where: { exportJobId },
          data: {
            state: ExportLifecycleState.ARCHIVED,
            userAction: "ARCHIVE",
            userConfirmedAt: new Date(),
          },
        }),
        // Create audit record
        prisma.cleanupAudit.create({
          data: {
            workspaceId,
            exportJobId,
            action: "ARCHIVE",
            itemCount: manifestFileIds.length,
            result: "SUCCESS",
          },
        }),
      ]);

      return { success: true, action: "ARCHIVE", affectedCount: manifestFileIds.length };
    }

    // 3. CONFIRMED CLEANUP OF WORKING COPIES
    if (action === "CLEANUP") {
      if (!confirmed) {
        throw new Error("Cleanup requires explicit user confirmation. Original ZIP will be retained.");
      }

      const storage = getStorageProvider();

      // Delete storage working copies and derived text ONLY for exact manifest items
      const deleteKeys: string[] = [];
      for (const id of manifestFileIds) {
        deleteKeys.push(`workspaces/${workspaceId}/files/${id}`);
        deleteKeys.push(`workspaces/${workspaceId}/text/${id}`);
      }

      await storage.deleteMany(deleteKeys);

      // Update database status: mark working copies as REMOVED_FROM_ACTIVE_WORKSPACE
      await prisma.$transaction([
        prisma.fileItem.updateMany({
          where: {
            id: { in: manifestFileIds },
            workspaceId,
          },
          data: {
            lifecycleState: LifecycleState.REMOVED_FROM_ACTIVE_WORKSPACE,
            removedAt: new Date(),
            extractedTextStorageRef: null,
          },
        }),
        prisma.exportLifecycle.update({
          where: { exportJobId },
          data: {
            state: ExportLifecycleState.REMOVED_FROM_ACTIVE_WORKSPACE,
            cleanupRequestedAt: new Date(),
            cleanupCompletedAt: new Date(),
            cleanupResult: "SUCCESS",
            userAction: "CLEANUP",
          },
        }),
        prisma.cleanupAudit.create({
          data: {
            workspaceId,
            exportJobId,
            action: "REMOVE_WORKING_COPIES",
            itemCount: manifestFileIds.length,
            result: "SUCCESS",
            errorSummary: null,
          },
        }),
      ]);

      return { success: true, action: "CLEANUP", affectedCount: manifestFileIds.length };
    }

    throw new Error(`Invalid post-export action: ${action}`);
  }
}
