import { NextResponse } from "next/server";
import { getStore } from "@/lib/store";
import { TaskService } from "@/lib/service";
import { ValidationError } from "@/lib/validation";

export const dynamic = "force-dynamic";

function service() {
  return new TaskService(getStore());
}

type Context = { params: Promise<{ id: string }> };

/** PATCH /api/tasks/:id — partial update (status changes, edits). */
export async function PATCH(request: Request, { params }: Context) {
  const { id } = await params;
  try {
    const body = await request.json().catch(() => null);
    const task = await service().update(id, body);
    if (!task) return NextResponse.json({ error: "Task not found" }, { status: 404 });
    return NextResponse.json({ task });
  } catch (error) {
    if (error instanceof ValidationError) {
      return NextResponse.json({ error: "Validation failed", fields: error.fields }, { status: 400 });
    }
    throw error;
  }
}

/** DELETE /api/tasks/:id */
export async function DELETE(_request: Request, { params }: Context) {
  const { id } = await params;
  const removed = await service().remove(id);
  if (!removed) return NextResponse.json({ error: "Task not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
