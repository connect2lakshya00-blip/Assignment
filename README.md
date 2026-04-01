# Task Manager API

A RESTful Task Manager API built with Node.js and Express. Supports creating, updating, deleting, completing, and assigning tasks with an in-memory data store.

---

## Setup

**Prerequisites:** Node.js 18+

```bash
cd task-api
npm install
npm start        # runs on http://localhost:3000
```

---

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | /tasks | List all tasks |
| GET | /tasks?status=todo | Filter by status |
| GET | /tasks?page=1&limit=10 | Paginated list |
| POST | /tasks | Create a task |
| PUT | /tasks/:id | Update a task |
| DELETE | /tasks/:id | Delete a task (returns 204) |
| PATCH | /tasks/:id/complete | Mark task as complete |
| PATCH | /tasks/:id/assign | Assign task to a user |
| GET | /tasks/stats | Counts by status + overdue count |

### Task shape

```json
{
  "id": "uuid",
  "title": "string",
  "description": "string",
  "status": "todo | in_progress | done",
  "priority": "low | medium | high",
  "dueDate": "ISO 8601 | null",
  "completedAt": "ISO 8601 | null",
  "assignee": "string | null",
  "createdAt": "ISO 8601"
}
```

### Sample requests

```bash
# Create a task
curl -X POST http://localhost:3000/tasks \
  -H "Content-Type: application/json" \
  -d '{"title": "Write tests", "priority": "high"}'

# Assign a task
curl -X PATCH http://localhost:3000/tasks/<id>/assign \
  -H "Content-Type: application/json" \
  -d '{"assignee": "Alice"}'

# Mark complete
curl -X PATCH http://localhost:3000/tasks/<id>/complete

# Get stats
curl http://localhost:3000/tasks/stats
```

---

## Testing

```bash
npm test           # run all tests
npm run coverage   # run with coverage report
```

**Coverage:** 96%+ across all source files.

---

## Bugs Found and Fixed

Three bugs were identified through testing and code review. See [BUGS.md](./BUGS.md) for full details.

| # | Bug | Fix |
|---|-----|-----|
| 1 | Pagination offset used `page * limit` instead of `(page - 1) * limit` — page 1 skipped first results | Changed to `(page - 1) * limit` |
| 2 | `completeTask` hardcoded `priority: "medium"` — overwrote original priority | Removed the hardcoded line |
| 3 | `getByStatus` used `.includes()` substring match instead of strict equality | Changed to `=== status` |

---

## New Feature — PATCH /tasks/:id/assign

Assigns a task to a named user.

**Request body:** `{ "assignee": "string" }`

**Validation:**
- `assignee` must be a non-empty string (400 if missing or blank)
- Whitespace is trimmed before storing
- Returns 404 if the task does not exist
- Reassignment is allowed

---

## Project Structure

```
task-api/
  src/
    app.js                   # Express app setup
    routes/tasks.js          # Route handlers
    services/taskService.js  # Business logic + in-memory store
    utils/validators.js      # Input validation
  tests/
    taskService.test.js      # Unit tests
    tasks.routes.test.js     # Integration tests
  BUGS.md                    # Bug report
  package.json
```
