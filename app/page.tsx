import { getStore } from "@/lib/store";
import { TaskService } from "@/lib/service";
import TaskBoard from "./components/TaskBoard";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const service = new TaskService(getStore());
  const [tasks, stats] = await Promise.all([service.list(), service.stats()]);

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6">
      <header className="mb-8">
        <p className="text-sm font-semibold uppercase tracking-widest text-indigo-600">
          Full-stack proof project
        </p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">SprintBoard</h1>
        <p className="mt-2 max-w-2xl text-slate-600">
          A task tracker with a Next.js front end, REST API routes, server-side
          validation and a real database behind it. Create, filter, update and
          delete tasks — every change round-trips through the API.
        </p>
      </header>

      <section className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-5" aria-label="Board statistics">
        <StatCard label="Total" value={stats.total} />
        <StatCard label="To do" value={stats.todo} />
        <StatCard label="In progress" value={stats.inProgress} />
        <StatCard label="Done" value={stats.done} />
        <StatCard label="Overdue" value={stats.overdue} tone={stats.overdue > 0 ? "warn" : "ok"} />
      </section>

      <div className="mb-8">
        <div className="mb-1 flex items-center justify-between text-sm text-slate-600">
          <span>Completion</span>
          <span className="font-semibold text-slate-900">{stats.completionRate}%</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-slate-200">
          <div
            className="h-full rounded-full bg-indigo-600 transition-all"
            style={{ width: `${stats.completionRate}%` }}
          />
        </div>
      </div>

      <TaskBoard initialTasks={tasks} />

      <footer className="mt-10 border-t border-slate-200 pt-4 text-sm text-slate-500">
        Built by Ankush Singh · TypeScript · React · Next.js App Router · Node.js ·
        PostgreSQL / SQLite · Tailwind CSS · Vitest
      </footer>
    </main>
  );
}

function StatCard({
  label,
  value,
  tone = "ok",
}: {
  label: string;
  value: number;
  tone?: "ok" | "warn";
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
      <p className={`mt-1 text-2xl font-bold ${tone === "warn" ? "text-red-600" : "text-slate-900"}`}>
        {value}
      </p>
    </div>
  );
}
