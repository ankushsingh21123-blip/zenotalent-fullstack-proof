import type { TaskInput, TaskPriority, TaskStatus } from "./types";

export const STATUSES: TaskStatus[] = ["todo", "in_progress", "done"];
export const PRIORITIES: TaskPriority[] = ["low", "medium", "high"];

export class ValidationError extends Error {
  readonly fields: Record<string, string>;
  constructor(fields: Record<string, string>) {
    super("Validation failed");
    this.name = "ValidationError";
    this.fields = fields;
  }
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function isRealDate(value: string): boolean {
  if (!ISO_DATE.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

/**
 * Validate and normalise a task payload. Throws ValidationError with a
 * per-field message map so API routes can return a clean 400 response.
 * With `partial: true` only the fields present are checked (for PATCH).
 */
export function validateTaskInput(
  raw: unknown,
  options: { partial?: boolean } = {},
): Partial<TaskInput> {
  if (raw === null || typeof raw !== "object" || Array.isArray(raw)) {
    throw new ValidationError({ body: "Request body must be a JSON object." });
  }
  const input = raw as Record<string, unknown>;
  const errors: Record<string, string> = {};
  const out: Partial<TaskInput> = {};
  const partial = options.partial === true;

  if (!partial || "title" in input) {
    const title = typeof input.title === "string" ? input.title.trim() : "";
    if (title.length < 3) errors.title = "Title must be at least 3 characters.";
    else if (title.length > 120) errors.title = "Title must be 120 characters or fewer.";
    else out.title = title;
  }

  if ("description" in input) {
    const description = typeof input.description === "string" ? input.description.trim() : "";
    if (description.length > 1000) errors.description = "Description must be 1000 characters or fewer.";
    else out.description = description;
  }

  if ("status" in input) {
    if (STATUSES.includes(input.status as TaskStatus)) out.status = input.status as TaskStatus;
    else errors.status = `Status must be one of: ${STATUSES.join(", ")}.`;
  }

  if ("priority" in input) {
    if (PRIORITIES.includes(input.priority as TaskPriority)) out.priority = input.priority as TaskPriority;
    else errors.priority = `Priority must be one of: ${PRIORITIES.join(", ")}.`;
  }

  if ("assignee" in input) {
    const assignee = typeof input.assignee === "string" ? input.assignee.trim() : "";
    if (assignee.length > 60) errors.assignee = "Assignee must be 60 characters or fewer.";
    else out.assignee = assignee;
  }

  if ("dueDate" in input) {
    if (input.dueDate === null || input.dueDate === "") out.dueDate = null;
    else if (typeof input.dueDate === "string" && isRealDate(input.dueDate)) out.dueDate = input.dueDate;
    else errors.dueDate = "Due date must be a real date in YYYY-MM-DD format.";
  }

  if (Object.keys(errors).length > 0) throw new ValidationError(errors);
  return out;
}
