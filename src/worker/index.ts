import { prisma } from "../lib/db";
import { getStorageProvider } from "../lib/storage";
import { getAIProvider } from "../lib/ai";
import { ArchiveExtractor } from "../lib/archive/extractor";
import { FileExtractor } from "../lib/extraction/extractors";
import { ExportEngine } from "../lib/export/engine";
import { CleanupLifecycleService } from "../lib/cleanup/lifecycle";
import { getQueueService, JobPayload } from "../lib/queue";
import { FileItemStatus, JobType, ProcessingStatus } from "@/domain/types";

export async function handleJob(job: JobPayload): Promise<void> {
  console.log(`[Worker] Processing job ${job.jobId} of type ${job.type} for workspace ${job.workspaceId}`);

  // Update ProcessingJob to PROCESSING
  await prisma.processingJob.update({
    where: { id: job.jobId },
    data: { status: ProcessingStatus.PROCESSING, startedAt: new Date() },
  });

  try {
    switch (job.type) {
      case JobType.ARCHIVE_INTAKE: {
        const { sourceArchiveId, storageKey } = job.data as { sourceArchiveId: string; storageKey: string };
        const storage = getStorageProvider();
        const zipBuffer = await storage.download(storageKey);

        const extractedFiles = ArchiveExtractor.extract(zipBuffer);

        // Save each extracted file to storage & database
        for (const file of extractedFiles) {
          const fileItemId = crypto.randomUUID();
          const fileStorageKey = `workspaces/${job.workspaceId}/files/${fileItemId}`;
          await storage.upload(fileStorageKey, file.buffer);

          // Extract bounded text
          const extraction = FileExtractor.extract(file.name, file.extension, file.buffer);
          let textRef: string | null = null;
          if (extraction.textSample) {
            textRef = `workspaces/${job.workspaceId}/text/${fileItemId}`;
            await storage.upload(textRef, Buffer.from(extraction.textSample, "utf8"), "text/plain");
          }

          // Create FileItem record
          const fileItem = await prisma.fileItem.create({
            data: {
              id: fileItemId,
              workspaceId: job.workspaceId,
              sourceArchiveId,
              originalPath: file.originalPath,
              originalName: file.name,
              extension: file.extension,
              mimeType: extraction.mimeType,
              size: BigInt(file.size),
              contentHash: file.contentHash,
              extractedTextStorageRef: textRef,
              status: FileItemStatus.EXTRACTED,
            },
          });

          // Perform AI classification
          const categories = await prisma.category.findMany({
            where: {
              OR: [{ workspaceId: job.workspaceId }, { workspaceId: null }],
            },
          });

          const aiProvider = getAIProvider();
          const classification = await aiProvider.classifyFile({
            fileId: fileItem.id,
            filename: fileItem.originalName,
            extension: fileItem.extension,
            size: Number(fileItem.size),
            extractedTextSample: extraction.textSample,
            allowedCategories: categories.map((c) => ({
              id: c.id,
              name: c.name,
              slug: c.slug,
              description: c.description || undefined,
            })),
          });

          // Save FileClassification
          await prisma.fileClassification.create({
            data: {
              fileItemId: fileItem.id,
              categoryId: classification.categoryId,
              confidenceScore: classification.confidence,
              aiReason: classification.reason,
              summary: classification.summary,
              reviewed: classification.confidence >= 0.85, // High confidence auto-approved, low confidence flagged
            },
          });

          // Save tags
          for (const tagName of classification.tags) {
            const tag = await prisma.tag.upsert({
              where: { name: tagName.toLowerCase().trim() },
              create: { name: tagName.toLowerCase().trim() },
              update: {},
            });
            await prisma.fileTag.upsert({
              where: { fileItemId_tagId: { fileItemId: fileItem.id, tagId: tag.id } },
              create: { fileItemId: fileItem.id, tagId: tag.id },
              update: {},
            });
          }

          // Update FileItem to CLASSIFIED
          await prisma.fileItem.update({
            where: { id: fileItem.id },
            data: { status: FileItemStatus.CLASSIFIED },
          });
        }

        // Update SourceArchive status
        await prisma.sourceArchive.update({
          where: { id: sourceArchiveId },
          data: { processingStatus: ProcessingStatus.COMPLETED },
        });

        break;
      }

      case JobType.EXPORT_GENERATION: {
        const { exportJobId, zipFilename, rootFolderName, preserveSubfolders } = job.data as any;
        await ExportEngine.generateExport({
          exportJobId,
          workspaceId: job.workspaceId,
          zipFilename,
          rootFolderName,
          preserveSubfolders,
        });
        break;
      }

      case JobType.CLEANUP_WORKING_COPIES: {
        const { exportJobId, action, confirmed } = job.data as any;
        await CleanupLifecycleService.handlePostExportAction({
          exportJobId,
          workspaceId: job.workspaceId,
          action,
          confirmed,
        });
        break;
      }
    }

    // Mark ProcessingJob as completed
    await prisma.processingJob.update({
      where: { id: job.jobId },
      data: { status: ProcessingStatus.COMPLETED, progress: 100, completedAt: new Date() },
    });
    console.log(`[Worker] Successfully completed job ${job.jobId}`);
  } catch (err) {
    console.error(`[Worker] Error processing job ${job.jobId}:`, err);
    await prisma.processingJob.update({
      where: { id: job.jobId },
      data: {
        status: ProcessingStatus.FAILED,
        errorMessage: err instanceof Error ? err.message : String(err),
        completedAt: new Date(),
      },
    });
  }
}

// Start worker listener when executed directly
if (require.main === module || process.argv[1]?.includes("worker")) {
  console.log("[Worker] TidyFlow Background Worker started. Listening for jobs...");
  const queue = getQueueService();
  queue.processJobs(handleJob);
}
