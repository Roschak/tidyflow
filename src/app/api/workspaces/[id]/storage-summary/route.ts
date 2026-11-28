import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { LifecycleState } from "@/domain/types";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: workspaceId } = await params;

    const [activeFiles, archivedFiles, removedFiles, sourceArchives, cleanupAudits] = await Promise.all([
      prisma.fileItem.findMany({
        where: { workspaceId, lifecycleState: LifecycleState.ACTIVE },
        select: { size: true },
      }),
      prisma.fileItem.findMany({
        where: { workspaceId, lifecycleState: LifecycleState.ARCHIVED },
        select: { size: true },
      }),
      prisma.fileItem.findMany({
        where: { workspaceId, lifecycleState: LifecycleState.REMOVED_FROM_ACTIVE_WORKSPACE },
        select: { size: true },
      }),
      prisma.sourceArchive.findMany({
        where: { workspaceId },
        select: { fileSize: true, originalName: true },
      }),
      prisma.cleanupAudit.findMany({
        where: { workspaceId },
        orderBy: { createdAt: "desc" },
        take: 10,
      }),
    ]);

    const activeBytes = activeFiles.reduce((acc, f) => acc + Number(f.size), 0);
    const archivedBytes = archivedFiles.reduce((acc, f) => acc + Number(f.size), 0);
    const cleanedBytes = removedFiles.reduce((acc, f) => acc + Number(f.size), 0);
    const originalArchiveBytes = sourceArchives.reduce((acc, a) => acc + Number(a.fileSize), 0);

    return NextResponse.json({
      activeFileCount: activeFiles.length,
      activeBytes,
      archivedFileCount: archivedFiles.length,
      archivedBytes,
      cleanedWorkingCopyCount: removedFiles.length,
      cleanedBytes,
      retainedSourceArchivesCount: sourceArchives.length,
      originalArchiveBytes,
      recentAudits: cleanupAudits,
    });
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch storage summary" }, { status: 500 });
  }
}
