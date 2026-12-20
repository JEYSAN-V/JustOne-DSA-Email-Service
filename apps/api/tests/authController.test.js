const assert = require('node:assert/strict');
const { test } = require('node:test');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { OAuth2Client } = require('google-auth-library');
const User = require('../models/User');
const { signup, login, googleAuth } = require('../controllers/authController');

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

test('signup rejects missing required fields without querying users', async (t) => {
  const findOne = t.mock.method(User, 'findOne', async () => null);
  const response = createResponse();

  await signup({ body: { email: '' } }, response);

  assert.equal(response.statusCode, 400);
  assert.deepEqual(response.body, { message: 'All fields are required' });
  assert.equal(findOne.mock.calls.length, 0);
});

test('signup rejects an invalid email format', async (t) => {
  const findOne = t.mock.method(User, 'findOne', async () => null);
  const response = createResponse();

  await signup({ body: { email: 'not-an-email', password: 'password1' } }, response);

  assert.equal(response.statusCode, 400);
  assert.deepEqual(response.body, { message: 'Please provide a valid email address' });
  assert.equal(findOne.mock.calls.length, 0);
});

test('signup rejects a password shorter than 6 characters', async (t) => {
  const findOne = t.mock.method(User, 'findOne', async () => null);
  const response = createResponse();

  await signup({ body: { email: 'learner@example.com', password: '12345' } }, response);

  assert.equal(response.statusCode, 400);
  assert.deepEqual(response.body, {
    message: 'Password must be at least 6 characters long',
  });
  assert.equal(findOne.mock.calls.length, 0);
});

test('signup rejects an existing email', async (t) => {
  t.mock.method(User, 'findOne', async () => ({ _id: 'existing-user' }));
  const response = createResponse();

  await signup(
    { body: { email: 'learner@example.com', password: 'password1' } },
    response,
  );

  assert.equal(response.statusCode, 400);
  assert.deepEqual(response.body, { message: 'User already exists' });
});

test('signup saves a password hash and returns a signed token', async (t) => {
  setEnvironment(t, 'JWT_SECRET', 'unit-test-secret');
  t.mock.method(User, 'findOne', async () => null);
  const save = t.mock.method(User.prototype, 'save', async function () {
    return this;
  });
  const response = createResponse();

  await signup(
    { body: { email: '  Learner@Example.com ', password: 'password1' } },
    response,
  );

  assert.equal(response.statusCode, 201);
  assert.equal(save.mock.calls.length, 1);
  const savedUser = save.mock.calls[0].this;
  assert.notEqual(savedUser.password, 'password1');
  assert.equal(await bcrypt.compare('password1', savedUser.password), true);
  assert.deepEqual(response.body.user, {
    id: savedUser._id,
    email: 'learner@example.com',
  });
  assert.equal(jwt.verify(response.body.token, 'unit-test-secret').id, String(savedUser._id));
});

test('login returns the same error for an unknown account', async (t) => {
  t.mock.method(User, 'findOne', async () => null);
  const response = createResponse();

  await login(
    { body: { email: 'unknown@example.com', password: 'password1' } },
    response,
  );

  assert.equal(response.statusCode, 400);
  assert.deepEqual(response.body, { message: 'Invalid credentials' });
});

test('login selects +password on Mongoose query and returns a token when matched', async (t) => {
  setEnvironment(t, 'JWT_SECRET', 'unit-test-secret');
  let selectedFields = null;
  t.mock.method(User, 'findOne', () => ({
    select: async (fields) => {
      selectedFields = fields;
      return {
        _id: 'user-123',
        email: 'learner@example.com',
        password: 'stored-hash',
      };
    },
  }));
  t.mock.method(bcrypt, 'compare', async () => true);
  const response = createResponse();

  await login(
    { body: { email: 'learner@example.com', password: 'password1' } },
    response,
  );

  assert.equal(selectedFields, '+password');
  assert.equal(response.statusCode, 200);
  assert.deepEqual(response.body.user, {
    id: 'user-123',
    email: 'learner@example.com',
  });
  assert.equal(jwt.verify(response.body.token, 'unit-test-secret').id, 'user-123');
});

test('Google auth rejects a missing credential', async () => {
  const response = createResponse();

  await googleAuth({ body: {} }, response);

  assert.equal(response.statusCode, 400);
  assert.deepEqual(response.body, { message: 'Google token is required' });
});

test('Google auth rejects an unverified email', async (t) => {
  setEnvironment(t, 'JWT_SECRET', 'unit-test-secret');
  setEnvironment(t, 'GOOGLE_CLIENT_ID', 'test-client-id');
  t.mock.method(OAuth2Client.prototype, 'verifyIdToken', async () => ({
    getPayload: () => ({ email: 'learner@example.com', email_verified: false }),
  }));
  const response = createResponse();

  await googleAuth({ body: { token: 'unverified-google-token' } }, response);

  assert.equal(response.statusCode, 400);
  assert.deepEqual(response.body, {
    message: 'Failed to retrieve verified email from Google',
  });
});

test('Google auth accepts a verified existing account', async (t) => {
  setEnvironment(t, 'JWT_SECRET', 'unit-test-secret');
  setEnvironment(t, 'GOOGLE_CLIENT_ID', 'test-client-id');
  t.mock.method(OAuth2Client.prototype, 'verifyIdToken', async () => ({
    getPayload: () => ({ email: 'learner@example.com', email_verified: true }),
  }));
  t.mock.method(User, 'findOne', async () => ({
    _id: 'user-123',
    email: 'learner@example.com',
  }));
  const response = createResponse();

  await googleAuth({ body: { token: 'verified-google-token' } }, response);

  assert.equal(response.statusCode, 200);
  assert.deepEqual(response.body.user, {
    id: 'user-123',
    email: 'learner@example.com',
  });
  assert.equal(jwt.verify(response.body.token, 'unit-test-secret').id, 'user-123');
});
