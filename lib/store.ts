import { randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import path from "node:path";
import type { Task } from "./types";
import { SEED_TASKS } from "./seed";

/**
 * Storage layer. SprintBoard talks to a database through this small
 * interface so the service and API layers never depend on a vendor.
 *
 * - If DATABASE_URL is set, tasks live in PostgreSQL (via `pg`).
 * - Otherwise a local SQLite file (Node's built-in node:sqlite) is used,
 *   so the app runs end-to-end with zero external services.
 */
export interface TaskStore {
  all(): Promise<Task[]>;
  get(id: string): Promise<Task | null>;
  insert(task: Task): Promise<Task>;
  update(id: string, patch: Partial<Task>): Promise<Task | null>;
  remove(id: string): Promise<boolean>;
  readonly backend: string;
}

const COLUMNS =
  "id, title, description, status, priority, assignee, due_date, created_at, updated_at";

interface Row {
  id: string;
  title: string;
  description: string;
  status: Task["status"];
  priority: Task["priority"];
  assignee: string;
  due_date: string | null;
  created_at: string;
  updated_at: string;
}

function rowToTask(row: Row): Task {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    status: row.status,
    priority: row.priority,
    assignee: row.assignee,
    dueDate: row.due_date,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function taskValues(task: Task): unknown[] {
  return [
    task.id,
    task.title,
    task.description,
    task.status,
    task.priority,
    task.assignee,
    task.dueDate,
    task.createdAt,
    task.updatedAt,
  ];
}

const CREATE_TABLE = `CREATE TABLE IF NOT EXISTS tasks (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'todo',
  priority TEXT NOT NULL DEFAULT 'medium',
  assignee TEXT NOT NULL DEFAULT '',
  due_date TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
)`;

/** SQLite-backed store (local development, tests, zero-config demo). */
export class SqliteTaskStore implements TaskStore {
  readonly backend = "sqlite";
  // node:sqlite is built into Node 22.5+; typed loosely to avoid a
  // dependency on experimental type definitions.
  private db: {
    exec(sql: string): void;
    prepare(sql: string): {
      all(...params: unknown[]): unknown[];
      get(...params: unknown[]): unknown;
      run(...params: unknown[]): { changes: number };
    };
  };

  constructor(filename = ":memory:", seed = false) {
    if (filename !== ":memory:") {
      mkdirSync(path.dirname(filename), { recursive: true });
    }
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { DatabaseSync } = require("node:sqlite");
    this.db = new DatabaseSync(filename);
    this.db.exec(CREATE_TABLE);
    if (seed) this.seedIfEmpty();
  }

  private seedIfEmpty(): void {
    const row = this.db.prepare("SELECT COUNT(*) AS n FROM tasks").get() as { n: number };
    if (row.n > 0) return;
    for (const seed of SEED_TASKS) {
      const now = new Date().toISOString();
      void this.insert({ ...seed, id: randomUUID(), createdAt: now, updatedAt: now });
    }
  }

  async all(): Promise<Task[]> {
    const rows = this.db
      .prepare(`SELECT ${COLUMNS} FROM tasks ORDER BY created_at ASC`)
      .all() as Row[];
    return rows.map(rowToTask);
  }

  async get(id: string): Promise<Task | null> {
    const row = this.db
      .prepare(`SELECT ${COLUMNS} FROM tasks WHERE id = ?`)
      .get(id) as Row | undefined;
    return row ? rowToTask(row) : null;
  }

  async insert(task: Task): Promise<Task> {
    this.db
      .prepare(`INSERT INTO tasks (${COLUMNS}) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .run(...taskValues(task));
    return task;
  }

  async update(id: string, patch: Partial<Task>): Promise<Task | null> {
    const current = await this.get(id);
    if (!current) return null;
    const next: Task = { ...current, ...patch, id, updatedAt: new Date().toISOString() };
    this.db
      .prepare(
        `UPDATE tasks SET title = ?, description = ?, status = ?, priority = ?,
         assignee = ?, due_date = ?, updated_at = ? WHERE id = ?`,
      )
      .run(
        next.title,
        next.description,
        next.status,
        next.priority,
        next.assignee,
        next.dueDate,
        next.updatedAt,
        id,
      );
    return next;
  }

  async remove(id: string): Promise<boolean> {
    const result = this.db.prepare("DELETE FROM tasks WHERE id = ?").run(id);
    return result.changes > 0;
  }
}

/** PostgreSQL-backed store (production, when DATABASE_URL is set). */
export class PostgresTaskStore implements TaskStore {
  readonly backend = "postgresql";
  private pool!: import("pg").Pool;
  private ready: Promise<void>;

  constructor(connectionString: string) {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { Pool } = require("pg");
    this.pool = new Pool({ connectionString });
    this.ready = (async () => {
      await this.pool.query(CREATE_TABLE);
      const { rows } = await this.pool.query("SELECT COUNT(*)::int AS n FROM tasks");
      if (rows[0].n === 0) {
        for (const seed of SEED_TASKS) {
          const now = new Date().toISOString();
          await this.insert({ ...seed, id: randomUUID(), createdAt: now, updatedAt: now });
        }
      }
    })();
  }

  async all(): Promise<Task[]> {
    await this.ready;
    const { rows } = await this.pool.query(
      `SELECT ${COLUMNS} FROM tasks ORDER BY created_at ASC`,
    );
    return (rows as Row[]).map(rowToTask);
  }

  async get(id: string): Promise<Task | null> {
    await this.ready;
    const { rows } = await this.pool.query(`SELECT ${COLUMNS} FROM tasks WHERE id = $1`, [id]);
    return rows[0] ? rowToTask(rows[0] as Row) : null;
  }

  async insert(task: Task): Promise<Task> {
    await this.ready;
    await this.pool.query(
      `INSERT INTO tasks (${COLUMNS}) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      taskValues(task),
    );
    return task;
  }

  async update(id: string, patch: Partial<Task>): Promise<Task | null> {
    await this.ready;
    const current = await this.get(id);
    if (!current) return null;
    const next: Task = { ...current, ...patch, id, updatedAt: new Date().toISOString() };
    await this.pool.query(
      `UPDATE tasks SET title = $1, description = $2, status = $3, priority = $4,
       assignee = $5, due_date = $6, updated_at = $7 WHERE id = $8`,
      [
        next.title,
        next.description,
        next.status,
        next.priority,
        next.assignee,
        next.dueDate,
        next.updatedAt,
        id,
      ],
    );
    return next;
  }

  async remove(id: string): Promise<boolean> {
    await this.ready;
    const result = await this.pool.query("DELETE FROM tasks WHERE id = $1", [id]);
    return (result.rowCount ?? 0) > 0;
  }
}

let singleton: TaskStore | null = null;

/** Process-wide store: PostgreSQL when DATABASE_URL is set, else SQLite. */
export function getStore(): TaskStore {
  if (singleton) return singleton;
  const url = process.env.DATABASE_URL;
  singleton = url
    ? new PostgresTaskStore(url)
    : new SqliteTaskStore(path.join(process.cwd(), ".data", "sprintboard.db"), true);
  return singleton;
}
