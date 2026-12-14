import { NextResponse } from "next/server";
import { getStore } from "@/lib/store";
import { TaskService } from "@/lib/service";

export const dynamic = "force-dynamic";

/** GET /api/stats — board totals for the dashboard header. */
export async function GET() {
  const stats = await new TaskService(getStore()).stats();
  return NextResponse.json({ stats });
}
