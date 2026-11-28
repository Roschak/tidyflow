import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { UpdateWorkspaceSchema } from "@/domain/schemas";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const workspace = await prisma.workspace.findUnique({
      where: { id },
      include: {
        categories: {
          include: {
            _count: {
              select: { classifications: true },
            },
          },
        },
        _count: {
          select: {
            fileItems: true,
            sourceArchives: true,
            exportJobs: true,
          },
        },
      },
    });

    if (!workspace) {
      return NextResponse.json({ error: "Workspace not found" }, { status: 404 });
    }

    return NextResponse.json(workspace);
  } catch (error) {
    console.error("Failed to fetch workspace:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await req.json();
    const validated = UpdateWorkspaceSchema.parse(body);

    const workspace = await prisma.workspace.update({
      where: { id },
      data: validated,
    });

    return NextResponse.json(workspace);
  } catch (error: any) {
    if (error.name === "ZodError") {
      return NextResponse.json({ error: "Invalid input", details: error.errors }, { status: 400 });
    }
    return NextResponse.json({ error: "Failed to update workspace" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    await prisma.workspace.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: "Failed to delete workspace" }, { status: 500 });
  }
}
