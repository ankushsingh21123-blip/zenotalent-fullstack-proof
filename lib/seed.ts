import type { Task } from "./types";

type SeedTask = Omit<Task, "id" | "createdAt" | "updatedAt">;

/** Starter rows so a fresh database shows a working board immediately. */
export const SEED_TASKS: SeedTask[] = [
  {
    title: "Design the task board layout",
    description: "Sketch the dashboard, filters and task cards before writing components.",
    status: "done",
    priority: "high",
    assignee: "Ankush",
    dueDate: null,
  },
  {
    title: "Build the tasks REST API",
    description: "CRUD endpoints with validation and consistent error responses.",
    status: "done",
    priority: "high",
    assignee: "Ankush",
    dueDate: null,
  },
  {
    title: "Wire the board to the API",
    description: "Create, edit, filter and delete tasks from the UI without a page reload.",
    status: "in_progress",
    priority: "medium",
    assignee: "Ankush",
    dueDate: null,
  },
  {
    title: "Add overdue highlighting",
    description: "Flag open tasks whose due date has passed, in the list and in stats.",
    status: "todo",
    priority: "medium",
    assignee: "",
    dueDate: null,
  },
  {
    title: "Write the README and run the test suite",
    description: "Document architecture, setup and test results; keep CI green.",
    status: "todo",
    priority: "low",
    assignee: "",
    dueDate: null,
  },
];
