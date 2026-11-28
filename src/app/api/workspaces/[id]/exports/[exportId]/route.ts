import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getStorageProvider } from "@/lib/storage";
import { ExportLifecycleState } from "@/domain/types";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; exportId: string }> }
) {
  try {
    const { id: workspaceId, exportId } = await params;
    const { searchParams } = new URL(req.url);
    const action = searchParams.get("action");

    const exportJob = await prisma.exportJob.findUnique({
      where: { id: exportId },
      include: {
        lifecycle: true,
        manifestItems: {
          include: { fileItem: true },
        },
      },
    });

    if (!exportJob || exportJob.workspaceId !== workspaceId) {
      return NextResponse.json({ error: "Export not found" }, { status: 404 });
    }

    // Download action
    if (action === "download") {
      if (!exportJob.outputFilePath) {
        return NextResponse.json({ error: "Export file not ready" }, { status: 400 });
      }

      const storage = getStorageProvider();
      const signedDownloadUrl = await storage.getSignedDownloadUrl(exportJob.outputFilePath, 3600);

      // Track DownloadInitiated
      await prisma.exportLifecycle.update({
        where: { exportJobId: exportId },
        data: {
          state: ExportLifecycleState.DOWNLOAD_INITIATED,
          downloadInitiatedAt: new Date(),
        },
      });

      return NextResponse.json({
        downloadUrl: signedDownloadUrl,
        filename: exportJob.name,
      });
    }

    // Preview action (exact folder tree and manifest items)
    const previewManifest = exportJob.manifestItems.map((m) => ({
      fileItemId: m.fileItemId,
      originalPath: m.relativeExportPath,
      name: m.fileItem.originalName,
      size: Number(m.fileSize),
      contentHash: m.contentHash,
    }));

    const totalBytes = previewManifest.reduce((acc, curr) => acc + curr.size, 0);

    return NextResponse.json({
      exportJobId: exportJob.id,
      name: exportJob.name,
      status: exportJob.status,
      lifecycleState: exportJob.lifecycle?.state,
      totalFiles: previewManifest.length,
      totalBytes,
      manifest: previewManifest,
    });
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch export details" }, { status: 500 });
  }
}
