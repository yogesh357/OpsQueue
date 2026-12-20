import { NextResponse } from "next/server";
import { getDatabaseHandle } from "@/lib/db";
import {
  createRequestRecord,
  listRequestsWithAgent,
} from "@/lib/services/ops-queue.service";
import { createRequestSchema } from "@/lib/validation/request.schema";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const handle = getDatabaseHandle();
    const requests = listRequestsWithAgent(handle);
    return NextResponse.json({ requests }, { status: 200 });
  } catch (error) {
    console.error("GET /api/requests failed:", error);
    return NextResponse.json(
      { error: "Failed to load requests." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  if (body === null || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json(
      { error: "Request body must be a JSON object." },
      { status: 400 }
    );
  }

  const parsed = createRequestSchema.safeParse(body);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const field = issue.path[0];
      if (typeof field === "string" && !fieldErrors[field]) {
        fieldErrors[field] = issue.message;
      }
    }

    return NextResponse.json(
      {
        error: "Validation failed.",
        fieldErrors,
      },
      { status: 400 }
    );
  }

  try {
    const handle = getDatabaseHandle();
    const created = createRequestRecord(handle, parsed.data);
    return NextResponse.json({ request: created }, { status: 201 });
  } catch (error) {
    console.error("POST /api/requests failed:", error);
    return NextResponse.json(
      { error: "Failed to create request." },
      { status: 500 }
    );
  }
}
