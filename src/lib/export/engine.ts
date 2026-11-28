import archiver from "archiver";
import crypto from "crypto";
import { PassThrough } from "stream";
import { getStorageProvider } from "../storage";
import { prisma } from "../db";
import { ExportLifecycleState, ProcessingStatus } from "@/domain/types";

export interface GenerateExportOptions {
  exportJobId: string;
  workspaceId: string;
  zipFilename: string;
  rootFolderName?: string;
  preserveSubfolders?: boolean;
}

export class ExportEngine {
  /**
   * Generates a new clean ZIP package from stored working copies without touching the source archive.
   */
  static async generateExport(options: GenerateExportOptions): Promise<{ storageKey: string; totalBytes: number; itemCount: number }> {
    const { exportJobId, workspaceId, zipFilename, rootFolderName, preserveSubfolders = true } = options;

    const exportJob = await prisma.exportJob.findUnique({
      where: { id: exportJobId },
      include: { manifestItems: { include: { fileItem: true } } },
    });

    if (!exportJob) throw new Error(`Export job not found: ${exportJobId}`);

    const storage = getStorageProvider();
    const archive = archiver("zip", { zlib: { level: 9 } });
    const passthrough = new PassThrough();
    const chunks: Buffer[] = [];

    passthrough.on("data", (chunk) => chunks.push(Buffer.from(chunk)));

    const streamPromise = new Promise<Buffer>((resolve, reject) => {
      passthrough.on("end", () => resolve(Buffer.concat(chunks)));
      passthrough.on("error", reject);
      archive.on("error", reject);
    });

    archive.pipe(passthrough);

    const rootPrefix = rootFolderName ? `${rootFolderName.replace(/^\/+|\/+$/g, "")}/` : "";

    for (const item of exportJob.manifestItems) {
      const file = item.fileItem;
      const fileBuffer = await storage.download(`workspaces/${workspaceId}/files/${file.id}`);

      let entryName = file.originalName;
      if (preserveSubfolders && file.originalPath) {
        entryName = file.originalPath.replace(/^\/+/, "");
      }
      const fullPath = `${rootPrefix}${entryName}`;

      archive.append(fileBuffer, { name: fullPath });
    }

    await archive.finalize();
    const finalZipBuffer = await streamPromise;

    const exportStorageKey = `workspaces/${workspaceId}/exports/${exportJobId}_${zipFilename}`;
    await storage.upload(exportStorageKey, finalZipBuffer, "application/zip");

    // Update ExportJob
    await prisma.exportJob.update({
      where: { id: exportJobId },
      status: ProcessingStatus.COMPLETED,
      outputFilePath: exportStorageKey,
      completedAt: new Date(),
    } as any);

    // Initialize or update ExportLifecycle
    await prisma.exportLifecycle.upsert({
      where: { exportJobId },
      create: {
        exportJobId,
        state: ExportLifecycleState.EXPORT_GENERATED,
      },
      update: {
        state: ExportLifecycleState.EXPORT_GENERATED,
      },
    });

    return {
      storageKey: exportStorageKey,
      totalBytes: finalZipBuffer.length,
      itemCount: exportJob.manifestItems.length,
    };
  }
}
