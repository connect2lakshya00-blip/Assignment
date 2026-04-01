const taskService = require('../src/services/taskService');

beforeEach(() => {
  taskService._reset();
});

// ─── create ──────────────────────────────────────────────────────────────────

describe('create', () => {
  test('creates task with defaults when only title given', () => {
    const task = taskService.create({ title: 'My task' });
    expect(task.id).toBeDefined();
    expect(task.title).toBe('My task');
    expect(task.status).toBe('todo');
    expect(task.priority).toBe('medium');
    expect(task.description).toBe('');
    expect(task.dueDate).toBeNull();
    expect(task.completedAt).toBeNull();
    expect(task.assignee).toBeNull();
    expect(task.createdAt).toBeDefined();
  });

  test('creates task with all fields provided', () => {
    const task = taskService.create({
      title: 'Full task',
      description: 'Some description',
      status: 'in_progress',
      priority: 'high',
      dueDate: '2026-12-01T00:00:00.000Z',
    });
    expect(task.title).toBe('Full task');
    expect(task.description).toBe('Some description');
    expect(task.status).toBe('in_progress');
    expect(task.priority).toBe('high');
    expect(task.dueDate).toBe('2026-12-01T00:00:00.000Z');
  });

  test('each task gets a unique id', () => {
    const t1 = taskService.create({ title: 'Task 1' });
    const t2 = taskService.create({ title: 'Task 2' });
    expect(t1.id).not.toBe(t2.id);
  });
});

// ─── getAll ───────────────────────────────────────────────────────────────────

describe('getAll', () => {
  test('returns empty array when no tasks exist', () => {
    expect(taskService.getAll()).toEqual([]);
  });

  test('returns all tasks', () => {
    taskService.create({ title: 'T1' });
    taskService.create({ title: 'T2' });
    expect(taskService.getAll()).toHaveLength(2);
  });

  test('returns a copy, not the internal array', () => {
    taskService.create({ title: 'T1' });
    const all = taskService.getAll();
    all.push({ fake: true });
    expect(taskService.getAll()).toHaveLength(1);
  });
});

// ─── findById ─────────────────────────────────────────────────────────────────

describe('findById', () => {
  test('returns the correct task', () => {
    const task = taskService.create({ title: 'Find me' });
    expect(taskService.findById(task.id)).toEqual(task);
  });

  test('returns undefined for unknown id', () => {
    expect(taskService.findById('does-not-exist')).toBeUndefined();
  });
});

// ─── getByStatus ──────────────────────────────────────────────────────────────

describe('getByStatus', () => {
  test('returns only tasks with matching status', () => {
    taskService.create({ title: 'Todo', status: 'todo' });
    taskService.create({ title: 'Done', status: 'done' });
    const result = taskService.getByStatus('todo');
    expect(result).toHaveLength(1);
    expect(result[0].title).toBe('Todo');
  });

  test('returns empty array when no tasks match', () => {
    taskService.create({ title: 'Todo', status: 'todo' });
    expect(taskService.getByStatus('done')).toHaveLength(0);
  });

  test('uses exact match, not substring match', () => {
    taskService.create({ title: 'In progress', status: 'in_progress' });
    // "in_progress" contains "in" — strict equality should not match "todo"
    expect(taskService.getByStatus('todo')).toHaveLength(0);
  });
});

// ─── getPaginated ─────────────────────────────────────────────────────────────

describe('getPaginated', () => {
  beforeEach(() => {
    for (let i = 1; i <= 15; i++) {
      taskService.create({ title: `Task ${i}` });
    }
  });

  test('page 1 returns first 10 results', () => {
    expect(taskService.getPaginated(1, 10)).toHaveLength(10);
  });

  test('page 2 returns remaining 5 results', () => {
    expect(taskService.getPaginated(2, 10)).toHaveLength(5);
  });

  test('page 3 returns empty when no more results', () => {
    expect(taskService.getPaginated(3, 10)).toHaveLength(0);
  });

  test('respects custom limit', () => {
    expect(taskService.getPaginated(1, 5)).toHaveLength(5);
  });
});

// ─── getStats ─────────────────────────────────────────────────────────────────

describe('getStats', () => {
  test('returns all zeros when no tasks', () => {
    expect(taskService.getStats()).toEqual({ todo: 0, in_progress: 0, done: 0, overdue: 0 });
  });

  test('counts tasks by status correctly', () => {
    taskService.create({ title: 'T1', status: 'todo' });
    taskService.create({ title: 'T2', status: 'todo' });
    taskService.create({ title: 'T3', status: 'in_progress' });
    taskService.create({ title: 'T4', status: 'done' });
    const stats = taskService.getStats();
    expect(stats.todo).toBe(2);
    expect(stats.in_progress).toBe(1);
    expect(stats.done).toBe(1);
  });

  test('counts overdue tasks (past dueDate, not done)', () => {
    taskService.create({ title: 'Overdue', status: 'todo', dueDate: '2020-01-01T00:00:00.000Z' });
    taskService.create({ title: 'Future', status: 'todo', dueDate: '2099-01-01T00:00:00.000Z' });
    taskService.create({ title: 'Done+overdue', status: 'done', dueDate: '2020-01-01T00:00:00.000Z' });
    expect(taskService.getStats().overdue).toBe(1);
  });

  test('task with no dueDate is not counted as overdue', () => {
    taskService.create({ title: 'No due date', status: 'todo' });
    expect(taskService.getStats().overdue).toBe(0);
  });
});

// ─── update ───────────────────────────────────────────────────────────────────

describe('update', () => {
  test('updates specified fields', () => {
    const task = taskService.create({ title: 'Original', priority: 'low' });
    const updated = taskService.update(task.id, { title: 'Updated', priority: 'high' });
    expect(updated.title).toBe('Updated');
    expect(updated.priority).toBe('high');
  });

  test('preserves fields not included in update', () => {
    const task = taskService.create({ title: 'Original', status: 'todo' });
    const updated = taskService.update(task.id, { title: 'New title' });
    expect(updated.status).toBe('todo');
  });

  test('returns null for unknown id', () => {
    expect(taskService.update('bad-id', { title: 'x' })).toBeNull();
  });
});

// ─── remove ───────────────────────────────────────────────────────────────────

describe('remove', () => {
  test('removes task and returns true', () => {
    const task = taskService.create({ title: 'Delete me' });
    expect(taskService.remove(task.id)).toBe(true);
    expect(taskService.findById(task.id)).toBeUndefined();
  });

  test('returns false for unknown id', () => {
    expect(taskService.remove('bad-id')).toBe(false);
  });

  test('does not affect other tasks', () => {
    const t1 = taskService.create({ title: 'Keep' });
    const t2 = taskService.create({ title: 'Delete' });
    taskService.remove(t2.id);
    expect(taskService.getAll()).toHaveLength(1);
    expect(taskService.findById(t1.id)).toBeDefined();
  });
});

// ─── completeTask ─────────────────────────────────────────────────────────────

describe('completeTask', () => {
  test('sets status to done and records completedAt', () => {
    const task = taskService.create({ title: 'Finish me' });
    const completed = taskService.completeTask(task.id);
    expect(completed.status).toBe('done');
    expect(completed.completedAt).not.toBeNull();
  });

  test('preserves original priority (not reset to medium)', () => {
    const task = taskService.create({ title: 'High priority task', priority: 'high' });
    const completed = taskService.completeTask(task.id);
    expect(completed.priority).toBe('high');
  });

  test('preserves low priority too', () => {
    const task = taskService.create({ title: 'Low priority task', priority: 'low' });
    const completed = taskService.completeTask(task.id);
    expect(completed.priority).toBe('low');
  });

  test('returns null for unknown id', () => {
    expect(taskService.completeTask('bad-id')).toBeNull();
  });
});

// ─── assignTask ───────────────────────────────────────────────────────────────

describe('assignTask', () => {
  test('assigns a user to a task', () => {
    const task = taskService.create({ title: 'Assign me' });
    const updated = taskService.assignTask(task.id, 'Alice');
    expect(updated.assignee).toBe('Alice');
  });

  test('can reassign to a different user', () => {
    const task = taskService.create({ title: 'Reassign me' });
    taskService.assignTask(task.id, 'Alice');
    const updated = taskService.assignTask(task.id, 'Bob');
    expect(updated.assignee).toBe('Bob');
  });

  test('preserves other task fields when assigning', () => {
    const task = taskService.create({ title: 'Keep fields', priority: 'high' });
    const updated = taskService.assignTask(task.id, 'Alice');
    expect(updated.title).toBe('Keep fields');
    expect(updated.priority).toBe('high');
  });

  test('returns null for unknown id', () => {
    expect(taskService.assignTask('bad-id', 'Alice')).toBeNull();
  });
});
