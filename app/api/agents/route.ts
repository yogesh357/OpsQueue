import { NextResponse } from "next/server";
import { getDatabaseHandle } from "@/lib/db";
import { listAgentsWithCapacity } from "@/lib/services/ops-queue.service";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const handle = getDatabaseHandle();
    const agents = listAgentsWithCapacity(handle);
    return NextResponse.json({ agents }, { status: 200 });
  } catch (error) {
    console.error("GET /api/agents failed:", error);
    return NextResponse.json(
      { error: "Failed to load agents." },
      { status: 500 }
    );
  }
}
