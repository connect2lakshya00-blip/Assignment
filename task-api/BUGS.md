# Bug Report

## Bug 1 — Pagination returns wrong page (Fixed)

**File:** `src/services/taskService.js` — `getPaginated()`

**Expected:** `GET /tasks?page=1&limit=10` returns the first 10 tasks.

**Actual:** Page 1 skips the first 10 tasks entirely. With 15 tasks, page 1 returns tasks 11–15 and page 2 returns nothing.

**Root cause:**
```js
// Before (buggy)
const offset = page * limit;        // page=1, limit=10 → offset=10

// After (fixed)
const offset = (page - 1) * limit;  // page=1, limit=10 → offset=0
```

**Discovered:** Integration test `pagination: page 1 returns first 10` failed — received 5 items instead of 10.

---

## Bug 2 — completeTask silently resets priority to "medium" (Fixed)

**File:** `src/services/taskService.js` — `completeTask()`

**Expected:** Completing a task preserves its original priority.

**Actual:** Any task marked complete has its priority overwritten to `"medium"`, regardless of what it was set to.

**Root cause:**
```js
// Before (buggy)
const updated = {
  ...task,
  priority: 'medium',   // hardcoded — destroys original priority
  status: 'done',
  completedAt: new Date().toISOString(),
};

// After (fixed)
const updated = {
  ...task,
  status: 'done',
  completedAt: new Date().toISOString(),
};
```

**Discovered:** Unit test `preserves original priority (not reset to medium)` failed — expected `"high"`, received `"medium"`.

---

## Bug 3 — getByStatus uses substring match instead of strict equality (Fixed)

**File:** `src/services/taskService.js` — `getByStatus()`

**Expected:** Filtering by `status=todo` returns only tasks with status exactly `"todo"`.

**Actual:** `t.status.includes(status)` does a substring check. Any status string containing the query as a substring would incorrectly match.

**Root cause:**
```js
// Before (buggy)
const getByStatus = (status) => tasks.filter((t) => t.status.includes(status));

// After (fixed)
const getByStatus = (status) => tasks.filter((t) => t.status === status);
```

**Discovered:** Code review — `.includes()` is semantically wrong for an exact enum match.
