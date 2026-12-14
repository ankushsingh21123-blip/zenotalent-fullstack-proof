# SprintBoard — full-stack task tracker

A working full-stack web application: a Next.js front end, REST API routes,
server-side validation, and a real database behind it. Built as a proof
project for a Full Stack Developer internship application.

**Stack:** TypeScript · React · Next.js (App Router) · Node.js · Tailwind CSS ·
PostgreSQL (via `pg`) with a zero-config SQLite fallback · Vitest

## What it does

- Dashboard with live board statistics (totals by status, overdue count,
  completion rate).
- Create tasks with title, description, priority, assignee and due date.
- Filter by status and search across title, description and assignee.
- Move tasks between **To do → In progress → Done** and delete them, with
  every change round-tripping through the REST API (no page reload).
- Overdue open tasks are flagged in the list and counted in the stats.
- Server-side validation returns per-field error messages (`400` with a
  `fields` map) that the form surfaces to the user.

## Architecture

```
app/
  page.tsx                  Server component: stats + board shell
  components/TaskBoard.tsx  Client component: form, filters, task cards
  api/
    tasks/route.ts          GET (list + filters) · POST (create)
    tasks/[id]/route.ts     PATCH (partial update) · DELETE
    stats/route.ts          GET board statistics
    health/route.ts         GET liveness + active database backend
lib/
  types.ts                  Task, filter and stats types
  validation.ts             Input validation with per-field errors
  service.ts                Business logic (filtering, stats, CRUD rules)
  store.ts                  Storage interface + PostgreSQL and SQLite stores
  seed.ts                   Starter rows for a fresh database
tests/
  validation.test.ts        Validation rules
  service.test.ts           Business logic against an in-memory store
  store.test.ts             SQLite round-trip and seeding
```

The service layer depends only on a small `TaskStore` interface, so the
database can be swapped without touching business logic or API routes:

- **`DATABASE_URL` set** → PostgreSQL via the `pg` driver (table is created
  automatically on first use).
- **`DATABASE_URL` unset** → a local SQLite file under `.data/`
  (Node's built-in `node:sqlite`), so the app runs end-to-end with zero
  external services.

## Run it locally

Requirements: Node.js 22.5+ (for the built-in SQLite) and npm.

```bash
npm install
npm run dev        # http://localhost:3000
```

To use PostgreSQL instead of the local SQLite file:

```bash
cp .env.example .env.local   # then set DATABASE_URL in .env.local
npm run dev
```

`.env.local` is git-ignored; no keys or secrets are committed.

Production build:

```bash
npm run build
npm start
```

## API

| Method | Route | Description |
| --- | --- | --- |
| GET | `/api/tasks?status=todo&priority=high&search=api` | List tasks, optionally filtered |
| POST | `/api/tasks` | Create a task (`201`, or `400` with field errors) |
| PATCH | `/api/tasks/:id` | Partial update (e.g. status change) |
| DELETE | `/api/tasks/:id` | Delete a task |
| GET | `/api/stats` | Totals by status, overdue count, completion rate |
| GET | `/api/health` | Liveness and active database backend |

## Tests

```bash
npm test           # Vitest
npm run typecheck  # tsc --noEmit
```

20 tests across three suites, all passing:

- **Validation (8):** valid payloads, trimming, short/missing titles,
  unknown status/priority, impossible due dates, non-object bodies,
  partial (PATCH) validation, per-field error reporting.
- **Service (8):** create with defaults, invalid input persists nothing,
  status/priority/search filtering, partial update, missing-task handling,
  delete, stats including overdue and completion rate, empty-board stats.
- **Store (4):** SQLite insert/get/list round-trip, partial updates with
  null due dates, seeding behaviour, backend reporting.

## Notes

- No authentication — this is a focused proof of full-stack fundamentals
  (front-end and back-end features, database/API integration, validation,
  testing and debugging), not a production multi-user product.
- The PostgreSQL store is implemented against the same interface and SQL
  shape as the tested SQLite store; it activates automatically when
  `DATABASE_URL` is provided.

## Author

Ankush Singh — Computer Science student at BITS Pilani.
GitHub: https://github.com/ankushsingh21123-blip
