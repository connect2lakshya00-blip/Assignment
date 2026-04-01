const taskService = require('../src/services/taskService');

beforeEach(() => {
  taskService._reset();
});

describe('taskService - create', () => {
  test('creates a task with required fields', () => {
    const task = taskService.create({ title: 'Test task' });
    expect(task.id).toBeDefined();
    expect(task.title).toBe('Test task');
    expect(task.status).toBe('todo');
    expect(task.priority).toBe('medium');
    expect(task.description).toBe('');
    expect(task.dueDate).toBeNull();
    expect(task.completedAt).toBeNull();
    expect(task.createdAt).toBeDefined();
  });

  test('creates a task with all fields provided', () => {
    const task = taskService.create({
      title: 'Full task',
      description: 'desc',
      status: 'in_progress',
      priority: 'high',
      dueDate: '2026-12-01T00:00:00.000Z',
    });
    expect(task.title).toBe('Full task');
    expect(task.status).toBe('in_progress');
    expect(task.priority).toBe('high');
    expect(task.dueDate).toBe('2026-12-01T00:00:00.000Z');
  });
});

describe('taskService - getAll', () => {
  test('returns empty array when no tasks', () => {
    expect(taskService.getAll()).toEqual([]);
  });

  test('returns all created tasks', () => {
    taskService.create({ title: 'Task 1' });
    taskService.create({ title: 'Task 2' });
    expect(taskService.getAll()).toHaveLength(2);
  });
});

describe('taskService - findById', () => {
  test('returns task by id', () => {
    const task = taskService.create({ title: 'Find me' });
    expect(taskService.findById(task.id)).toEqual(task);
  });

  test('returns undefined for non-existent id', () => {
    expect(taskService.findById('non-existent-id')).toBeUndefined();
  });
});

describe('taskService - getByStatus', () => {
  test('returns tasks matching status', () => {
    taskService.create({ title: 'Todo task', status: 'todo' });
    taskService.create({ title: 'Done task', status: 'done' });
    const result = taskService.getByStatus('todo');
    expect(result).toHaveLength(1);
    expect(result[0].title).toBe('Todo task');
  });

  test('returns empty array when no tasks match status', () => {
    taskService.create({ title: 'Todo task', status: 'todo' });
    expect(taskService.getByStatus('done')).toHaveLength(0);
  });

  test('does not return tasks with non-matching status', () => {
    taskService.create({ title: 'In progress', status: 'in_progress' });
    const result = taskService.getByStatus('todo');
    expect(result).toHaveLength(0);
  });
});

describe('taskService - getPaginated', () => {
  beforeEach(() => {
    for (let i = 1; i <= 15; i++) {
      taskService.create({ title: `Task ${i}` });
    }
  });

  test('page 1 returns first set of results', () => {
    const result = taskService.getPaginated(1, 10);
    expect(result).toHaveLength(10);
  });

  test('page 2 returns remaining results', () => {
    const result = taskService.getPaginated(2, 10);
    expect(result).toHaveLength(5);
  });

  test('respects limit', () => {
    const result = taskService.getPaginated(1, 5);
    expect(result).toHaveLength(5);
  });
});

describe('taskService - getStats', () => {
  test('returns zero counts when no tasks', () => {
    const stats = taskService.getStats();
    expect(stats).toEqual({ todo: 0, in_progress: 0, done: 0, overdue: 0 });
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
    taskService.create({ title: 'Not overdue', status: 'todo', dueDate: '2099-01-01T00:00:00.000Z' });
    taskService.create({ title: 'Done overdue', status: 'done', dueDate: '2020-01-01T00:00:00.000Z' });
    const stats = taskService.getStats();
    expect(stats.overdue).toBe(1);
  });
});

describe('taskService - update', () => {
  test('updates task fields', () => {
    const task = taskService.create({ title: 'Original' });
    const updated = taskService.update(task.id, { title: 'Updated', priority: 'high' });
    expect(updated.title).toBe('Updated');
    expect(updated.priority).toBe('high');
  });

  test('returns null for non-existent id', () => {
    expect(taskService.update('bad-id', { title: 'x' })).toBeNull();
  });
});

describe('taskService - remove', () => {
  test('removes existing task and returns true', () => {
    const task = taskService.create({ title: 'Delete me' });
    expect(taskService.remove(task.id)).toBe(true);
    expect(taskService.findById(task.id)).toBeUndefined();
  });

  test('returns false for non-existent id', () => {
    expect(taskService.remove('bad-id')).toBe(false);
  });
});

describe('taskService - completeTask', () => {
  test('sets status to done and sets completedAt', () => {
    const task = taskService.create({ title: 'Finish me' });
    const completed = taskService.completeTask(task.id);
    expect(completed.status).toBe('done');
    expect(completed.completedAt).not.toBeNull();
  });

  test('should preserve original priority when completing', () => {
    const task = taskService.create({ title: 'High priority', priority: 'high' });
    const completed = taskService.completeTask(task.id);
    expect(completed.priority).toBe('high');
  });

  test('returns null for non-existent id', () => {
    expect(taskService.completeTask('bad-id')).toBeNull();
  });
});
