import { NextResponse } from "next/server";
import { getStore } from "@/lib/store";
import { TaskService } from "@/lib/service";
import { ValidationError, PRIORITIES, STATUSES } from "@/lib/validation";
import type { TaskPriority, TaskStatus } from "@/lib/types";

export const dynamic = "force-dynamic";

function service() {
  return new TaskService(getStore());
}

/** GET /api/tasks?status=todo&priority=high&search=api */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const status = params.get("status") as TaskStatus | null;
  const priority = params.get("priority") as TaskPriority | null;
  if (status && !STATUSES.includes(status)) {
    return NextResponse.json({ error: `Unknown status: ${status}` }, { status: 400 });
  }
  if (priority && !PRIORITIES.includes(priority)) {
    return NextResponse.json({ error: `Unknown priority: ${priority}` }, { status: 400 });
  }
  const tasks = await service().list({
    status: status ?? undefined,
    priority: priority ?? undefined,
    search: params.get("search") ?? undefined,
  });
  return NextResponse.json({ tasks });
}

/** POST /api/tasks — create a task. */
export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const task = await service().create(body);
    return NextResponse.json({ task }, { status: 201 });
  } catch (error) {
    if (error instanceof ValidationError) {
      return NextResponse.json({ error: "Validation failed", fields: error.fields }, { status: 400 });
    }
    throw error;
  }
}
