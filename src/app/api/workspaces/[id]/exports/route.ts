import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/db";
import { CreateExportSchema } from "@/domain/schemas";
import { ExportEngine } from "@/lib/export/engine";
import { ExportLifecycleState, ExportType, LifecycleState, ProcessingStatus } from "@/domain/types";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: workspaceId } = await params;
    const exports = await prisma.exportJob.findMany({
      where: { workspaceId },
      include: {
        lifecycle: true,
        _count: { select: { manifestItems: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(exports);
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch exports" }, { status: 500 });
  }
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: workspaceId } = await params;
    const body = await req.json();
    const validated = CreateExportSchema.parse(body);

    // Determine files to include in manifest
    let fileQuery: any = {
      workspaceId,
      lifecycleState: LifecycleState.ACTIVE, // Only active files can be exported
    };

    if (validated.exportType === ExportType.CATEGORY && validated.categoryId) {
      fileQuery.classifications = { some: { categoryId: validated.categoryId } };
    } else if (validated.exportType === ExportType.SELECTED_FILES && validated.fileItemIds) {
      fileQuery.id = { in: validated.fileItemIds };
    }

    const filesToExport = await prisma.fileItem.findMany({
      where: fileQuery,
    });

    if (filesToExport.length === 0) {
      return NextResponse.json({ error: "No active files found matching export criteria" }, { status: 400 });
    }

    const exportJobId = crypto.randomUUID();
    const safeZipName = validated.name.endsWith(".zip") ? validated.name : `${validated.name}.zip`;

    // Create ExportJob and immutable ExportManifestItems
    const exportJob = await prisma.$transaction(async (tx) => {
      const job = await tx.exportJob.create({
        data: {
          id: exportJobId,
          workspaceId,
          name: safeZipName,
          exportType: validated.exportType,
          status: ProcessingStatus.PROCESSING,
        },
      });

      await tx.exportManifestItem.createMany({
        data: filesToExport.map((file) => ({
          exportJobId,
          fileItemId: file.id,
          relativeExportPath: file.originalPath,
          contentHash: file.contentHash,
          fileSize: file.size,
        })),
      });

      await tx.exportLifecycle.create({
        data: {
          exportJobId,
          state: ExportLifecycleState.NOT_EXPORTED,
        },
      });

      return job;
    });

    // Generate ZIP synchronously for preview/download readiness
    const exportResult = await ExportEngine.generateExport({
      exportJobId: exportJob.id,
      workspaceId,
      zipFilename: safeZipName,
      rootFolderName: validated.rootFolderName,
      preserveSubfolders: validated.preserveSubfolders,
    });

    return NextResponse.json({
      exportJobId: exportJob.id,
      name: safeZipName,
      fileCount: exportResult.itemCount,
      totalBytes: exportResult.totalBytes,
      status: ProcessingStatus.COMPLETED,
    });
  } catch (error: any) {
    console.error("Export creation error:", error);
    return NextResponse.json({ error: error.message || "Failed to create export" }, { status: 500 });
  }
}
