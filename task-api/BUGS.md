# Bug Report

## Bug 1: Pagination returns wrong page (FIXED)

**File:** `src/services/taskService.js` — `getPaginated()`

**Expected:** `GET /tasks?page=1&limit=10` returns the first 10 tasks.

**Actual:** Page 1 skips the first 10 tasks and returns tasks 11-20. Page 2 returns nothing if there are only 15 tasks.

**Root cause:**
```js
// Buggy
const offset = page * limit;  // page=1, limit=10 → offset=10 (skips first 10!)

// Fixed
const offset = (page - 1) * limit;  // page=1, limit=10 → offset=0 (correct)
```

**Discovered:** Test `page 1 returns first set of results` failed — received 5 items (tasks 11-15) instead of 10.

**Fix applied:** Changed `page * limit` to `(page - 1) * limit`.

---

## Bug 2: completeTask silently resets priority to "medium" (FIXED)

**File:** `src/services/taskService.js` — `completeTask()`

**Expected:** Completing a task preserves its original priority.

**Actual:** Any task marked complete has its priority overwritten to `"medium"`, regardless of what it was.

**Root cause:**
```js
// Buggy
const updated = {
  ...task,
  priority: 'medium',  // hardcoded — overwrites high/low priority tasks
  status: 'done',
  completedAt: new Date().toISOString(),
};

// Fixed — removed the hardcoded priority line
const updated = {
  ...task,
  status: 'done',
  completedAt: new Date().toISOString(),
};
```

**Discovered:** Test `should preserve original priority when completing` failed — expected `"high"`, received `"medium"`.

**Fix applied:** Removed the `priority: 'medium'` line from `completeTask`.

---

## Bug 3: getByStatus uses substring match instead of strict equality (FIXED)

**File:** `src/services/taskService.js` — `getByStatus()`

**Expected:** Filtering by `status=todo` returns only tasks with status exactly `"todo"`.

**Actual:** Uses `t.status.includes(status)` — a substring match. If a status value ever contained another as a substring (e.g. a custom status `"todo_blocked"`), it would incorrectly match.

**Root cause:**
```js
// Buggy
const getByStatus = (status) => tasks.filter((t) => t.status.includes(status));

// Fixed
const getByStatus = (status) => tasks.filter((t) => t.status === status);
```

**Discovered:** Code review — the `.includes()` call is semantically wrong for an exact status match.

**Fix applied:** Changed `.includes(status)` to `=== status`.

---

## New Feature: PATCH /tasks/:id/assign

**Design decisions:**
- `assignee` must be a non-empty string — empty/whitespace strings are rejected with 400.
- Whitespace is trimmed from the assignee name before storing.
- Reassignment is allowed — no restriction on overwriting an existing assignee (easy to change if business rules require it).
- Returns 404 if the task does not exist.
- `assignee` field defaults to `null` on task creation.
