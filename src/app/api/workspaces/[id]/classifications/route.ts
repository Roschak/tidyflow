import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { BulkClassificationReviewSchema, ClassificationReviewSchema } from "@/domain/schemas";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: workspaceId } = await params;
    const { searchParams } = new URL(req.url);
    const unreviewedOnly = searchParams.get("unreviewedOnly") === "true";

    const where: any = {
      fileItem: { workspaceId },
    };

    if (unreviewedOnly) {
      where.reviewed = false;
    }

    const classifications = await prisma.fileClassification.findMany({
      where,
      include: {
        fileItem: {
          include: {
            fileTags: { include: { tag: true } },
          },
        },
        category: true,
      },
      orderBy: { confidenceScore: "asc" }, // Show lowest confidence first for review
    });

    const serialized = classifications.map((c) => ({
      ...c,
      fileItem: {
        ...c.fileItem,
        size: Number(c.fileItem.size),
      },
    }));

    return NextResponse.json(serialized);
  } catch (error) {
    console.error("Failed to fetch classifications:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// Single file review / manual override
export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const body = await req.json();
    const { fileItemId, categoryId, tags = [] } = body;

    const classification = await prisma.fileClassification.findFirst({
      where: { fileItemId },
    });

    if (!classification) {
      return NextResponse.json({ error: "Classification not found" }, { status: 404 });
    }

    await prisma.fileClassification.update({
      where: { id: classification.id },
      data: {
        categoryId,
        reviewed: true,
        reviewedAt: new Date(),
      },
    });

    // Update tags
    if (tags.length > 0) {
      for (const tagName of tags) {
        const tag = await prisma.tag.upsert({
          where: { name: tagName.toLowerCase().trim() },
          create: { name: tagName.toLowerCase().trim() },
          update: {},
        });
        await prisma.fileTag.upsert({
          where: { fileItemId_tagId: { fileItemId, tagId: tag.id } },
          create: { fileItemId, tagId: tag.id },
          update: {},
        });
      }
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: "Failed to update review" }, { status: 500 });
  }
}

// Bulk review approval
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const body = await req.json();
    const { fileItemIds, categoryId } = BulkClassificationReviewSchema.parse(body);

    await prisma.fileClassification.updateMany({
      where: { fileItemId: { in: fileItemIds } },
      data: {
        categoryId,
        reviewed: true,
        reviewedAt: new Date(),
      },
    });

    return NextResponse.json({ success: true, count: fileItemIds.length });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to bulk review" }, { status: 400 });
  }
}
