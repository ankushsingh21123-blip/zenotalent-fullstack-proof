import { beforeEach, describe, expect, it } from "vitest";
import { SqliteTaskStore } from "@/lib/store";
import { TaskService } from "@/lib/service";
import { ValidationError } from "@/lib/validation";

describe("TaskService (in-memory SQLite store)", () => {
  let service: TaskService;

  beforeEach(() => {
    service = new TaskService(new SqliteTaskStore(":memory:"));
  });

  it("creates a task with defaults and persists it", async () => {
    const created = await service.create({ title: "First task" });
    expect(created.id).toBeTruthy();
    expect(created.status).toBe("todo");
    expect(created.priority).toBe("medium");
    expect(created.dueDate).toBeNull();

    const listed = await service.list();
    expect(listed).toHaveLength(1);
    expect(listed[0].title).toBe("First task");
  });

  it("rejects invalid input without persisting anything", async () => {
    await expect(service.create({ title: "ab" })).rejects.toBeInstanceOf(ValidationError);
    expect(await service.list()).toHaveLength(0);
  });

  it("filters by status, priority and search text", async () => {
    await service.create({ title: "Build the API", priority: "high", assignee: "Ankush" });
    await service.create({ title: "Polish the UI", priority: "low", status: "in_progress" });
    await service.create({ title: "Write docs", priority: "high", status: "done" });

    expect(await service.list({ status: "done" })).toHaveLength(1);
    expect(await service.list({ priority: "high" })).toHaveLength(2);
    expect(await service.list({ search: "ankush" })).toHaveLength(1);
    expect(await service.list({ search: "API" })).toHaveLength(1);
    expect(await service.list({ status: "todo", priority: "low" })).toHaveLength(0);
  });

  it("updates a task partially and bumps updatedAt", async () => {
    const created = await service.create({ title: "Move me" });
    const updated = await service.update(created.id, { status: "done" });
    expect(updated?.status).toBe("done");
    expect(updated?.title).toBe("Move me");
    expect((updated?.updatedAt ?? "") >= created.updatedAt).toBe(true);
  });

  it("returns null when updating or deleting a missing task", async () => {
    expect(await service.update("missing-id", { status: "done" })).toBeNull();
    expect(await service.remove("missing-id")).toBe(false);
  });

  it("deletes a task", async () => {
    const created = await service.create({ title: "Delete me" });
    expect(await service.remove(created.id)).toBe(true);
    expect(await service.list()).toHaveLength(0);
  });

  it("computes stats including overdue and completion rate", async () => {
    await service.create({ title: "Done thing", status: "done", dueDate: "2026-01-01" });
    await service.create({ title: "Late thing", status: "todo", dueDate: "2026-01-02" });
    await service.create({ title: "Future thing", status: "in_progress", dueDate: "2027-01-01" });
    await service.create({ title: "No date thing", status: "todo" });

    const stats = await service.stats(new Date("2026-06-01T00:00:00Z"));
    expect(stats).toEqual({
      total: 4,
      todo: 2,
      inProgress: 1,
      done: 1,
      overdue: 1, // the done task is not overdue; the late open one is
      completionRate: 25,
    });
  });

  it("reports zeroed stats for an empty board", async () => {
    const stats = await service.stats();
    expect(stats.total).toBe(0);
    expect(stats.completionRate).toBe(0);
  });
});
