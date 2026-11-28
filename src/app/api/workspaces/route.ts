import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { CreateWorkspaceSchema } from "@/domain/schemas";
import { SYSTEM_CATEGORIES } from "@/domain/types";

export async function GET() {
  try {
    const workspaces = await prisma.workspace.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        _count: {
          select: {
            fileItems: true,
            exportJobs: true,
          },
        },
      },
    });
    return NextResponse.json(workspaces);
  } catch (error) {
    console.error("Failed to fetch workspaces:", error);
    return NextResponse.json({ error: "Failed to fetch workspaces" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const validated = CreateWorkspaceSchema.parse(body);

    // Create workspace and seed system categories
    const workspace = await prisma.$transaction(async (tx) => {
      const ws = await tx.workspace.create({
        data: {
          name: validated.name,
          description: validated.description,
        },
      });

      // Seed built-in categories for this workspace
      await tx.category.createMany({
        data: SYSTEM_CATEGORIES.map((cat) => ({
          workspaceId: ws.id,
          name: cat.name,
          slug: cat.slug,
          description: cat.description,
          color: cat.color,
          isSystemCategory: true,
        })),
      });

      return ws;
    });

    return NextResponse.json(workspace, { status: 201 });
  } catch (error: any) {
    if (error.name === "ZodError") {
      return NextResponse.json({ error: "Invalid workspace input", details: error.errors }, { status: 400 });
    }
    console.error("Failed to create workspace:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
