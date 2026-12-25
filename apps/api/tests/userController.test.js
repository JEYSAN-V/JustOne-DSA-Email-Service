const assert = require('node:assert/strict');
const { test } = require('node:test');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const User = require('../models/User');
const authMiddleware = require('../middleware/authMiddleware');
const { getMe, updateMe } = require('../controllers/userController');
const { createApp } = require('../index');

const createResponse = () => ({
  statusCode: 200,
  body: undefined,
  status(code) {
    this.statusCode = code;
    return this;
  },
  json(body) {
    this.body = body;
    return this;
  },
});

const setEnvironment = (t, key, value) => {
  const previous = process.env[key];
  process.env[key] = value;
  t.after(() => {
    if (previous === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = previous;
    }
  });
};

test('authMiddleware rejects requests without a Bearer token', () => {
  const req = { headers: {} };
  const res = createResponse();
  let nextCalled = false;

  authMiddleware(req, res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, false);
  assert.equal(res.statusCode, 401);
});

test('authMiddleware attaches req.userId for a valid JWT', (t) => {
  setEnvironment(t, 'JWT_SECRET', 'unit-test-secret');
  const token = jwt.sign({ id: 'user-123' }, 'unit-test-secret');
  const req = { headers: { authorization: `Bearer ${token}` } };
  const res = createResponse();
  let nextCalled = false;

  authMiddleware(req, res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, true);
  assert.equal(req.userId, 'user-123');
});

test('getMe returns user profile and fixed daily schedule', async (t) => {
  t.mock.method(User, 'findById', async () => ({
    _id: 'user-123',
    email: 'learner@example.com',
    paused: false,
    authProvider: 'google',
    providers: ['google'],
    emailVerified: true,
    lastSent: { leetcode: null, gfg: null },
  }));
  const res = createResponse();

  await getMe({ userId: 'user-123' }, res);

  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body.user, {
    id: 'user-123',
    email: 'learner@example.com',
    paused: false,
    authProvider: 'google',
    providers: ['google'],
    emailVerified: true,
    platforms: ['leetcode', 'gfg'],
    schedule: '06:30 IST',
    lastSent: { leetcode: null, gfg: null },
  });
});

test('updateMe rejects non-boolean paused values', async (t) => {
  const update = t.mock.method(User, 'findByIdAndUpdate', async () => null);
  const res = createResponse();

  await updateMe({ userId: 'user-123', body: { paused: 'yes' } }, res);

  assert.equal(res.statusCode, 400);
  assert.deepEqual(res.body, { message: 'paused must be a boolean' });
  assert.equal(update.mock.calls.length, 0);
});

test('updateMe persists paused state and returns updated profile', async (t) => {
  t.mock.method(User, 'findByIdAndUpdate', async (id, payload) => {
    assert.equal(id, 'user-123');
    assert.deepEqual(payload, { $set: { paused: true } });
    return {
      _id: 'user-123',
      email: 'learner@example.com',
      paused: true,
      lastSent: { leetcode: null, gfg: null },
    };
  });
  const res = createResponse();

  await updateMe({ userId: 'user-123', body: { paused: true } }, res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.user.paused, true);
});

test('/health reports 503 when database is disconnected', async (t) => {
  setEnvironment(t, 'NODE_ENV', 'test');
  const app = createApp();
  const server = app.listen(0);
  t.after(() => server.close());

  const { port } = server.address();
  const response = await fetch(`http://127.0.0.1:${port}/health`);
  const body = await response.json();

  assert.equal(mongoose.connection.readyState, 0);
  assert.equal(response.status, 503);
  assert.deepEqual(body, { status: 'error', db: 'disconnected' });
});
