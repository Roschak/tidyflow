import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/db";
import { getStorageProvider } from "@/lib/storage";
import { getQueueService } from "@/lib/queue";
import { env } from "@/lib/env";
import { ArchiveValidator } from "@/lib/archive/validator";
import { ArchiveExtractor } from "@/lib/archive/extractor";
import { FileExtractor } from "@/lib/extraction/extractors";
import { getAIProvider } from "@/lib/ai";
import { FileItemStatus, JobType, ProcessingStatus } from "@/domain/types";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: workspaceId } = await params;
    const contentType = req.headers.get("content-type") || "";

    // 1. Check if direct multipart upload or JSON presigned request
    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      const file = formData.get("file") as File;
      if (!file) {
        return NextResponse.json({ error: "No file provided" }, { status: 400 });
      }

      if (file.size > env.MAX_UPLOAD_SIZE_BYTES) {
        return NextResponse.json(
          { error: `File exceeds maximum allowed size (${env.MAX_UPLOAD_SIZE_BYTES} bytes)` },
          { status: 400 }
        );
      }

      const buffer = Buffer.from(await file.arrayBuffer());
      const fileHash = crypto.createHash("sha256").update(buffer).digest("hex");

      // Security check: validate archive before writing
      const validation = ArchiveValidator.validate(buffer);
      if (!validation.valid) {
        return NextResponse.json({ error: validation.error }, { status: 400 });
      }

      const storage = getStorageProvider();
      const sourceArchiveId = crypto.randomUUID();
      const storageKey = `workspaces/${workspaceId}/archives/${sourceArchiveId}_${file.name}`;
      await storage.upload(storageKey, buffer, "application/zip");

      // Save SourceArchive record
      const sourceArchive = await prisma.sourceArchive.create({
        data: {
          id: sourceArchiveId,
          workspaceId,
          originalName: file.name,
          fileSize: BigInt(file.size),
          fileHash,
          storagePath: storageKey,
          processingStatus: ProcessingStatus.PROCESSING,
        },
      });

      // Create ProcessingJob
      const jobId = crypto.randomUUID();
      await prisma.processingJob.create({
        data: {
          id: jobId,
          workspaceId,
          type: JobType.ARCHIVE_INTAKE,
          status: ProcessingStatus.PROCESSING,
          startedAt: new Date(),
        },
      });

      // Process archive entries (Sync extraction for fast responsive experience, or enqueue)
      const extractedFiles = ArchiveExtractor.extract(buffer);
      const categories = await prisma.category.findMany({
        where: { OR: [{ workspaceId }, { workspaceId: null }] },
      });
      const aiProvider = getAIProvider();

      for (const extracted of extractedFiles) {
        const fileItemId = crypto.randomUUID();
        const fileStorageKey = `workspaces/${workspaceId}/files/${fileItemId}`;
        await storage.upload(fileStorageKey, extracted.buffer);

        const extraction = FileExtractor.extract(extracted.name, extracted.extension, extracted.buffer);
        let textRef: string | null = null;
        if (extraction.textSample) {
          textRef = `workspaces/${workspaceId}/text/${fileItemId}`;
          await storage.upload(textRef, Buffer.from(extraction.textSample, "utf8"), "text/plain");
        }

        const fileItem = await prisma.fileItem.create({
          data: {
            id: fileItemId,
            workspaceId,
            sourceArchiveId: sourceArchive.id,
            originalPath: extracted.originalPath,
            originalName: extracted.name,
            extension: extracted.extension,
            mimeType: extraction.mimeType,
            size: BigInt(extracted.size),
            contentHash: extracted.contentHash,
            extractedTextStorageRef: textRef,
            status: FileItemStatus.EXTRACTED,
          },
        });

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

        await prisma.fileClassification.create({
          data: {
            fileItemId: fileItem.id,
            categoryId: classification.categoryId,
            confidenceScore: classification.confidence,
            aiReason: classification.reason,
            summary: classification.summary,
            reviewed: classification.confidence >= 0.85,
          },
        });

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

        await prisma.fileItem.update({
          where: { id: fileItem.id },
          data: { status: FileItemStatus.CLASSIFIED },
        });
      }

      await prisma.sourceArchive.update({
        where: { id: sourceArchive.id },
        data: { processingStatus: ProcessingStatus.COMPLETED },
      });

      await prisma.processingJob.update({
        where: { id: jobId },
        data: { status: ProcessingStatus.COMPLETED, progress: 100, completedAt: new Date() },
      });

      return NextResponse.json({
        success: true,
        sourceArchiveId: sourceArchive.id,
        filesExtracted: extractedFiles.length,
      });
    }

    // 2. Presigned URL Request (Direct-to-R2 upload for large archives)
    const body = await req.json();
    const { filename, fileSize, contentType: mimeType = "application/zip" } = body;

    const storage = getStorageProvider();
    const sourceArchiveId = crypto.randomUUID();
    const storageKey = `workspaces/${workspaceId}/archives/${sourceArchiveId}_${filename}`;
    const signedUrl = await storage.getSignedUploadUrl(storageKey, mimeType, 3600);

    return NextResponse.json({
      uploadUrl: signedUrl,
      storageKey,
      sourceArchiveId,
    });
  } catch (error: any) {
    console.error("Upload error:", error);
    return NextResponse.json({ error: error.message || "Failed to process upload" }, { status: 500 });
  }
}
