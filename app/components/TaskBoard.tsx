"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { Task, TaskPriority, TaskStatus } from "@/lib/types";

const STATUS_LABEL: Record<TaskStatus, string> = {
  todo: "To do",
  in_progress: "In progress",
  done: "Done",
};

const STATUS_STYLE: Record<TaskStatus, string> = {
  todo: "bg-slate-100 text-slate-700",
  in_progress: "bg-amber-100 text-amber-800",
  done: "bg-emerald-100 text-emerald-800",
};

const PRIORITY_STYLE: Record<TaskPriority, string> = {
  low: "bg-slate-100 text-slate-600",
  medium: "bg-sky-100 text-sky-800",
  high: "bg-red-100 text-red-800",
};

function isOverdue(task: Task): boolean {
  return (
    task.status !== "done" &&
    task.dueDate !== null &&
    task.dueDate < new Date().toISOString().slice(0, 10)
  );
}

export default function TaskBoard({ initialTasks }: { initialTasks: Task[] }) {
  const router = useRouter();
  const [tasks, setTasks] = useState<Task[]>(initialTasks);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | TaskStatus>("all");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<TaskPriority>("medium");
  const [assignee, setAssignee] = useState("");
  const [dueDate, setDueDate] = useState("");

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tasks.filter((task) => {
      if (statusFilter !== "all" && task.status !== statusFilter) return false;
      if (q && !`${task.title} ${task.description} ${task.assignee}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [tasks, search, statusFilter]);

  async function refresh() {
    const res = await fetch("/api/tasks", { cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as { tasks: Task[] };
      setTasks(data.tasks);
    }
    router.refresh(); // re-render server stats
  }

  async function createTask(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          priority,
          assignee,
          dueDate: dueDate || null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const fields = data.fields ? Object.values(data.fields).join(" ") : data.error;
        setError(fields ?? "Could not create the task.");
        return;
      }
      setTitle("");
      setDescription("");
      setAssignee("");
      setDueDate("");
      setPriority("medium");
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  async function changeStatus(task: Task, status: TaskStatus) {
    setError(null);
    const res = await fetch(`/api/tasks/${task.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (!res.ok) {
      setError("Could not update the task status.");
      return;
    }
    await refresh();
  }

  async function deleteTask(task: Task) {
    setError(null);
    const res = await fetch(`/api/tasks/${task.id}`, { method: "DELETE" });
    if (!res.ok) {
      setError("Could not delete the task.");
      return;
    }
    await refresh();
  }

  const inputClass =
    "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200";

  return (
    <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
      <form
        onSubmit={createTask}
        className="h-fit rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <h2 className="mb-4 text-base font-semibold">New task</h2>
        <label className="mb-3 block text-sm">
          <span className="mb-1 block font-medium text-slate-700">Title</span>
          <input
            className={inputClass}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Ship the API pagination"
            required
            minLength={3}
            maxLength={120}
          />
        </label>
        <label className="mb-3 block text-sm">
          <span className="mb-1 block font-medium text-slate-700">Description</span>
          <textarea
            className={inputClass}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            maxLength={1000}
            placeholder="What does done look like?"
          />
        </label>
        <div className="mb-3 grid grid-cols-2 gap-3">
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-slate-700">Priority</span>
            <select
              className={inputClass}
              value={priority}
              onChange={(e) => setPriority(e.target.value as TaskPriority)}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </label>
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-slate-700">Due date</span>
            <input
              type="date"
              className={inputClass}
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </label>
        </div>
        <label className="mb-4 block text-sm">
          <span className="mb-1 block font-medium text-slate-700">Assignee</span>
          <input
            className={inputClass}
            value={assignee}
            onChange={(e) => setAssignee(e.target.value)}
            maxLength={60}
            placeholder="Name"
          />
        </label>
        {error && (
          <p className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {busy ? "Adding…" : "Add task"}
        </button>
      </form>

      <section aria-label="Tasks">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row">
          <input
            className={inputClass}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search title, description or assignee…"
            aria-label="Search tasks"
          />
          <select
            className={`${inputClass} sm:w-44`}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as "all" | TaskStatus)}
            aria-label="Filter by status"
          >
            <option value="all">All statuses</option>
            <option value="todo">To do</option>
            <option value="in_progress">In progress</option>
            <option value="done">Done</option>
          </select>
        </div>

        {visible.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
            No tasks match. Add one, or clear the search and filters.
          </p>
        ) : (
          <ul className="space-y-3">
            {visible.map((task) => (
              <li
                key={task.id}
                className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3
                      className={`font-semibold ${
                        task.status === "done" ? "text-slate-400 line-through" : "text-slate-900"
                      }`}
                    >
                      {task.title}
                    </h3>
                    {task.description && (
                      <p className="mt-1 text-sm text-slate-600">{task.description}</p>
                    )}
                    <p className="mt-2 text-xs text-slate-500">
                      {task.assignee ? `Assignee: ${task.assignee} · ` : ""}
                      {task.dueDate ? `Due ${task.dueDate}` : "No due date"}
                      {isOverdue(task) && (
                        <span className="ml-2 font-semibold text-red-600">Overdue</span>
                      )}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-medium ${PRIORITY_STYLE[task.priority]}`}
                    >
                      {task.priority}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-medium ${STATUS_STYLE[task.status]}`}
                    >
                      {STATUS_LABEL[task.status]}
                    </span>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                  <label className="text-xs font-medium text-slate-500" htmlFor={`status-${task.id}`}>
                    Move to
                  </label>
                  <select
                    id={`status-${task.id}`}
                    className="rounded-md border border-slate-300 px-2 py-1 text-xs"
                    value={task.status}
                    onChange={(e) => changeStatus(task, e.target.value as TaskStatus)}
                  >
                    <option value="todo">To do</option>
                    <option value="in_progress">In progress</option>
                    <option value="done">Done</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => deleteTask(task)}
                    className="ml-auto rounded-md px-2 py-1 text-xs font-medium text-red-600 transition hover:bg-red-50"
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
