import { NextResponse } from "next/server";
import { getDatabaseHandle } from "@/lib/db";
import { runAssignmentTransaction } from "@/lib/services/ops-queue.service";

export const dynamic = "force-dynamic";

export async function POST() {
  try {
    const handle = getDatabaseHandle();
    const result = runAssignmentTransaction(handle);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    console.error("POST /api/assignments/run failed:", error);
    return NextResponse.json(
      { error: "Failed to run assignment operation." },
      { status: 500 }
    );
  }
}
