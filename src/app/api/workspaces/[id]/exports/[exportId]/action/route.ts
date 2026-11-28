import { NextRequest, NextResponse } from "next/server";
import { PostExportActionSchema } from "@/domain/schemas";
import { CleanupLifecycleService } from "@/lib/cleanup/lifecycle";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; exportId: string }> }
) {
  try {
    const { id: workspaceId, exportId } = await params;
    const body = await req.json();
    const validated = PostExportActionSchema.parse(body);

    const result = await CleanupLifecycleService.handlePostExportAction({
      exportJobId: exportId,
      workspaceId,
      action: validated.action,
      confirmed: validated.confirmCleanup,
    });

    return NextResponse.json(result);
  } catch (error: any) {
    console.error("Post-export action error:", error);
    return NextResponse.json({ error: error.message || "Failed to execute post-export action" }, { status: 400 });
  }
}
