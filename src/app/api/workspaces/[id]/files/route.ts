import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { LifecycleState } from "@/domain/types";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: workspaceId } = await params;
    const { searchParams } = new URL(req.url);

    const categoryId = searchParams.get("categoryId");
    const search = searchParams.get("search")?.toLowerCase().trim();
    const lifecycleState = searchParams.get("lifecycle") || LifecycleState.ACTIVE;
    const reviewed = searchParams.get("reviewed");

    // Lifecycle-aware query: default to ACTIVE files
    const where: any = {
      workspaceId,
      lifecycleState: lifecycleState as LifecycleState,
    };

    if (categoryId) {
      where.classifications = {
        some: { categoryId },
      };
    }

    if (reviewed !== null && reviewed !== undefined && reviewed !== "") {
      where.classifications = {
        ...where.classifications,
        some: {
          ...where.classifications?.some,
          reviewed: reviewed === "true",
        },
      };
    }

    if (search) {
      where.OR = [
        { originalName: { contains: search, mode: "insensitive" } },
        { extension: { contains: search, mode: "insensitive" } },
        { fileTags: { some: { tag: { name: { contains: search, mode: "insensitive" } } } } },
      ];
    }

    const files = await prisma.fileItem.findMany({
      where,
      include: {
        classifications: {
          include: { category: true },
        },
        fileTags: {
          include: { tag: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const serialized = files.map((f) => ({
      ...f,
      size: Number(f.size),
    }));

    return NextResponse.json(serialized);
  } catch (error) {
    console.error("Failed to fetch files:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
