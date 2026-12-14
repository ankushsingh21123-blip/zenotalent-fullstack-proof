import { NextResponse } from "next/server";
import { getStore } from "@/lib/store";

export const dynamic = "force-dynamic";

/** GET /api/health — liveness plus which database backend is active. */
export async function GET() {
  const store = getStore();
  const tasks = await store.all();
  return NextResponse.json({ ok: true, backend: store.backend, tasks: tasks.length });
}
