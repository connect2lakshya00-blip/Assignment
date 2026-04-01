const request = require('supertest');
const app = require('../src/app');
const taskService = require('../src/services/taskService');

beforeEach(() => {
  taskService._reset();
});

const post = (body) =>
  request(app).post('/tasks').send(body);

const createTask = (overrides = {}) =>
  post({ title: 'Test Task', ...overrides });

// ─── GET /tasks ───────────────────────────────────────────────────────────────

describe('GET /tasks', () => {
  test('returns empty array initially', async () => {
    const res = await request(app).get('/tasks');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  test('returns all tasks', async () => {
    await createTask({ title: 'T1' });
    await createTask({ title: 'T2' });
    const res = await request(app).get('/tasks');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
  });

  test('filters by status', async () => {
    await createTask({ title: 'Todo task', status: 'todo' });
    await createTask({ title: 'Done task', status: 'done' });
    const res = await request(app).get('/tasks?status=todo');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].title).toBe('Todo task');
  });

  test('returns empty array for unknown status', async () => {
    await createTask();
    const res = await request(app).get('/tasks?status=unknown');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  test('pagination: page 1 returns first 10', async () => {
    for (let i = 1; i <= 15; i++) await createTask({ title: `Task ${i}` });
    const res = await request(app).get('/tasks?page=1&limit=10');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(10);
  });

  test('pagination: page 2 returns remaining 5', async () => {
    for (let i = 1; i <= 15; i++) await createTask({ title: `Task ${i}` });
    const res = await request(app).get('/tasks?page=2&limit=10');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(5);
  });
});

// ─── GET /tasks/stats ─────────────────────────────────────────────────────────

describe('GET /tasks/stats', () => {
  test('returns zero counts when no tasks', async () => {
    const res = await request(app).get('/tasks/stats');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ todo: 0, in_progress: 0, done: 0, overdue: 0 });
  });

  test('returns correct status counts', async () => {
    await createTask({ status: 'todo' });
    await createTask({ status: 'in_progress' });
    await createTask({ status: 'done' });
    const res = await request(app).get('/tasks/stats');
    expect(res.body.todo).toBe(1);
    expect(res.body.in_progress).toBe(1);
    expect(res.body.done).toBe(1);
  });

  test('counts overdue tasks correctly', async () => {
    await createTask({ status: 'todo', dueDate: '2020-01-01T00:00:00.000Z' });
    await createTask({ status: 'done', dueDate: '2020-01-01T00:00:00.000Z' });
    const res = await request(app).get('/tasks/stats');
    expect(res.body.overdue).toBe(1);
  });
});

// ─── POST /tasks ──────────────────────────────────────────────────────────────

describe('POST /tasks', () => {
  test('creates task and returns 201', async () => {
    const res = await createTask({ title: 'New Task', priority: 'high' });
    expect(res.status).toBe(201);
    expect(res.body.id).toBeDefined();
    expect(res.body.title).toBe('New Task');
    expect(res.body.priority).toBe('high');
  });

  test('returns 400 when title is missing', async () => {
    const res = await post({ priority: 'low' });
    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });

  test('returns 400 when title is empty string', async () => {
    const res = await post({ title: '   ' });
    expect(res.status).toBe(400);
  });

  test('returns 400 for invalid status', async () => {
    const res = await post({ title: 'T', status: 'invalid' });
    expect(res.status).toBe(400);
  });

  test('returns 400 for invalid priority', async () => {
    const res = await post({ title: 'T', priority: 'urgent' });
    expect(res.status).toBe(400);
  });

  test('returns 400 for invalid dueDate', async () => {
    const res = await post({ title: 'T', dueDate: 'not-a-date' });
    expect(res.status).toBe(400);
  });

  test('defaults status to todo and priority to medium', async () => {
    const res = await post({ title: 'Defaults' });
    expect(res.body.status).toBe('todo');
    expect(res.body.priority).toBe('medium');
  });
});

// ─── PUT /tasks/:id ───────────────────────────────────────────────────────────

describe('PUT /tasks/:id', () => {
  test('updates task fields', async () => {
    const created = await createTask({ title: 'Original' });
    const res = await request(app)
      .put(`/tasks/${created.body.id}`)
      .send({ title: 'Updated', priority: 'low' });
    expect(res.status).toBe(200);
    expect(res.body.title).toBe('Updated');
    expect(res.body.priority).toBe('low');
  });

  test('returns 404 for unknown id', async () => {
    const res = await request(app).put('/tasks/fake-id').send({ title: 'x' });
    expect(res.status).toBe(404);
    expect(res.body.error).toBe('Task not found');
  });

  test('returns 400 for invalid status', async () => {
    const created = await createTask();
    const res = await request(app)
      .put(`/tasks/${created.body.id}`)
      .send({ status: 'invalid' });
    expect(res.status).toBe(400);
  });

  test('returns 400 when title is empty string', async () => {
    const created = await createTask();
    const res = await request(app)
      .put(`/tasks/${created.body.id}`)
      .send({ title: '' });
    expect(res.status).toBe(400);
  });
});

// ─── DELETE /tasks/:id ────────────────────────────────────────────────────────

describe('DELETE /tasks/:id', () => {
  test('deletes task and returns 204', async () => {
    const created = await createTask();
    const res = await request(app).delete(`/tasks/${created.body.id}`);
    expect(res.status).toBe(204);
  });

  test('returns 404 for unknown id', async () => {
    const res = await request(app).delete('/tasks/fake-id');
    expect(res.status).toBe(404);
    expect(res.body.error).toBe('Task not found');
  });

  test('task is gone after deletion', async () => {
    const created = await createTask();
    await request(app).delete(`/tasks/${created.body.id}`);
    const all = await request(app).get('/tasks');
    expect(all.body).toHaveLength(0);
  });
});

// ─── PATCH /tasks/:id/complete ────────────────────────────────────────────────

describe('PATCH /tasks/:id/complete', () => {
  test('marks task as done with completedAt set', async () => {
    const created = await createTask();
    const res = await request(app).patch(`/tasks/${created.body.id}/complete`);
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('done');
    expect(res.body.completedAt).not.toBeNull();
  });

  test('preserves original priority when completing', async () => {
    const created = await createTask({ priority: 'high' });
    const res = await request(app).patch(`/tasks/${created.body.id}/complete`);
    expect(res.body.priority).toBe('high');
  });

  test('returns 404 for unknown id', async () => {
    const res = await request(app).patch('/tasks/fake-id/complete');
    expect(res.status).toBe(404);
    expect(res.body.error).toBe('Task not found');
  });
});

// ─── PATCH /tasks/:id/assign ──────────────────────────────────────────────────

describe('PATCH /tasks/:id/assign', () => {
  test('assigns task to a user', async () => {
    const created = await createTask();
    const res = await request(app)
      .patch(`/tasks/${created.body.id}/assign`)
      .send({ assignee: 'Alice' });
    expect(res.status).toBe(200);
    expect(res.body.assignee).toBe('Alice');
  });

  test('trims whitespace from assignee name', async () => {
    const created = await createTask();
    const res = await request(app)
      .patch(`/tasks/${created.body.id}/assign`)
      .send({ assignee: '  Bob  ' });
    expect(res.status).toBe(200);
    expect(res.body.assignee).toBe('Bob');
  });

  test('can reassign to a different user', async () => {
    const created = await createTask();
    await request(app).patch(`/tasks/${created.body.id}/assign`).send({ assignee: 'Alice' });
    const res = await request(app)
      .patch(`/tasks/${created.body.id}/assign`)
      .send({ assignee: 'Bob' });
    expect(res.status).toBe(200);
    expect(res.body.assignee).toBe('Bob');
  });

  test('returns 400 when assignee is missing', async () => {
    const created = await createTask();
    const res = await request(app)
      .patch(`/tasks/${created.body.id}/assign`)
      .send({});
    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });

  test('returns 400 when assignee is empty string', async () => {
    const created = await createTask();
    const res = await request(app)
      .patch(`/tasks/${created.body.id}/assign`)
      .send({ assignee: '   ' });
    expect(res.status).toBe(400);
  });

  test('returns 404 for unknown task id', async () => {
    const res = await request(app)
      .patch('/tasks/fake-id/assign')
      .send({ assignee: 'Alice' });
    expect(res.status).toBe(404);
    expect(res.body.error).toBe('Task not found');
  });
});
