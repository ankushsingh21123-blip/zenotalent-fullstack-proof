import { describe, expect, it } from "vitest";
import { SqliteTaskStore } from "@/lib/store";
import type { Task } from "@/lib/types";

function makeTask(overrides: Partial<Task> = {}): Task {
  const now = new Date().toISOString();
  return {
    id: "task-1",
    title: "Stored task",
    description: "Round-trip through SQLite",
    status: "todo",
    priority: "medium",
    assignee: "Ankush",
    dueDate: "2026-12-25",
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

describe("SqliteTaskStore", () => {
  it("round-trips a task through insert, get and all", async () => {
    const store = new SqliteTaskStore(":memory:");
    const task = makeTask();
    await store.insert(task);

    expect(await store.get("task-1")).toEqual(task);
    expect(await store.all()).toHaveLength(1);
    expect(await store.get("nope")).toBeNull();
  });

  it("persists partial updates and null due dates", async () => {
    const store = new SqliteTaskStore(":memory:");
    await store.insert(makeTask());
    const updated = await store.update("task-1", { status: "done", dueDate: null });
    expect(updated?.status).toBe("done");
    expect(updated?.dueDate).toBeNull();
    expect((await store.get("task-1"))?.status).toBe("done");
  });

  it("seeds starter tasks only when asked and only into an empty table", async () => {
    const seeded = new SqliteTaskStore(":memory:", true);
    const tasks = await seeded.all();
    expect(tasks.length).toBeGreaterThan(0);
    expect(tasks.some((t) => t.title.includes("REST API"))).toBe(true);

    const plain = new SqliteTaskStore(":memory:");
    expect(await plain.all()).toHaveLength(0);
  });

  it("reports its backend name", () => {
    expect(new SqliteTaskStore(":memory:").backend).toBe("sqlite");
  });
});
