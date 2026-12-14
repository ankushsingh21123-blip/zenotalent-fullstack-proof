import { randomUUID } from "node:crypto";
import type { Task, TaskFilter, TaskStats } from "./types";
import type { TaskStore } from "./store";
import { validateTaskInput } from "./validation";

/**
 * Business logic for tasks. Kept separate from the API routes and the
 * storage layer so it can be unit-tested directly against an in-memory
 * store, and reviewed without HTTP or SQL noise.
 */
export class TaskService {
  constructor(private store: TaskStore) {}

  async list(filter: TaskFilter = {}): Promise<Task[]> {
    const tasks = await this.store.all();
    const search = filter.search?.trim().toLowerCase();
    return tasks.filter((task) => {
      if (filter.status && task.status !== filter.status) return false;
      if (filter.priority && task.priority !== filter.priority) return false;
      if (
        search &&
        !`${task.title} ${task.description} ${task.assignee}`.toLowerCase().includes(search)
      ) {
        return false;
      }
      return true;
    });
  }

  async create(raw: unknown): Promise<Task> {
    const input = validateTaskInput(raw);
    const now = new Date().toISOString();
    const task: Task = {
      id: randomUUID(),
      title: input.title as string,
      description: input.description ?? "",
      status: input.status ?? "todo",
      priority: input.priority ?? "medium",
      assignee: input.assignee ?? "",
      dueDate: input.dueDate ?? null,
      createdAt: now,
      updatedAt: now,
    };
    return this.store.insert(task);
  }

  async update(id: string, raw: unknown): Promise<Task | null> {
    const patch = validateTaskInput(raw, { partial: true });
    return this.store.update(id, patch);
  }

  async remove(id: string): Promise<boolean> {
    return this.store.remove(id);
  }

  async stats(today = new Date()): Promise<TaskStats> {
    const tasks = await this.store.all();
    const todayIso = today.toISOString().slice(0, 10);
    const done = tasks.filter((t) => t.status === "done").length;
    return {
      total: tasks.length,
      todo: tasks.filter((t) => t.status === "todo").length,
      inProgress: tasks.filter((t) => t.status === "in_progress").length,
      done,
      overdue: tasks.filter(
        (t) => t.status !== "done" && t.dueDate !== null && t.dueDate < todayIso,
      ).length,
      completionRate: tasks.length === 0 ? 0 : Math.round((done / tasks.length) * 100),
    };
  }
}
