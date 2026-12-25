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
  if (value === undefined) {
    delete process.env[key];
  } else {
    process.env[key] = value;
  }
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

test('signup rejects an existing local email with 409', async (t) => {
  t.mock.method(User, 'findOne', async () => ({
    _id: 'existing-user',
    authProvider: 'local',
    providers: ['local'],
  }));
  const response = createResponse();

  await signup(
    { body: { email: 'learner@example.com', password: 'password1' } },
    response,
  );

  assert.equal(response.statusCode, 409);
  assert.deepEqual(response.body, { message: 'User already exists' });
});

test('signup rejects an existing Google-only email with a helpful hint', async (t) => {
  t.mock.method(User, 'findOne', async () => ({
    _id: 'google-user',
    authProvider: 'google',
    providers: ['google'],
  }));
  const response = createResponse();

  await signup(
    { body: { email: 'learner@example.com', password: 'password1' } },
    response,
  );

  assert.equal(response.statusCode, 409);
  assert.match(response.body.message, /Google Sign-In/i);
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
  assert.equal(savedUser.emailVerified, false);
  assert.deepEqual(Array.from(savedUser.providers), ['local']);
  assert.deepEqual(response.body.user, {
    id: savedUser._id,
    email: 'learner@example.com',
    authProvider: 'local',
    providers: ['local'],
    emailVerified: false,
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

test('login guides Google-only users back to Google Sign-In', async (t) => {
  t.mock.method(User, 'findOne', () => ({
    select: async () => ({
      _id: 'google-user',
      email: 'learner@example.com',
      authProvider: 'google',
      providers: ['google'],
      password: undefined,
    }),
  }));
  const response = createResponse();

  await login(
    { body: { email: 'learner@example.com', password: 'password1' } },
    response,
  );

  assert.equal(response.statusCode, 400);
  assert.match(response.body.message, /Google Sign-In/i);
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
        authProvider: 'local',
        providers: ['local'],
        emailVerified: false,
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
    authProvider: 'local',
    providers: ['local'],
    emailVerified: false,
  });
  assert.equal(jwt.verify(response.body.token, 'unit-test-secret').id, 'user-123');
});

test('Google auth rejects a missing credential', async () => {
  const response = createResponse();

  await googleAuth({ body: {} }, response);

  assert.equal(response.statusCode, 400);
  assert.deepEqual(response.body, { message: 'Google token is required' });
});

test('Google auth returns 503 when GOOGLE_CLIENT_ID is missing', async (t) => {
  setEnvironment(t, 'GOOGLE_CLIENT_ID', undefined);
  const response = createResponse();

  await googleAuth({ body: { token: 'some-google-token' } }, response);

  assert.equal(response.statusCode, 503);
  assert.deepEqual(response.body, {
    message: 'Google sign-in is not configured on the server',
  });
});

test('Google auth rejects an unverified or missing email_verified flag', async (t) => {
  setEnvironment(t, 'JWT_SECRET', 'unit-test-secret');
  setEnvironment(t, 'GOOGLE_CLIENT_ID', 'test-client-id');
  t.mock.method(OAuth2Client.prototype, 'verifyIdToken', async () => ({
    getPayload: () => ({ email: 'learner@example.com', sub: 'google-sub-1' }),
  }));
  const response = createResponse();

  await googleAuth({ body: { token: 'unverified-google-token' } }, response);

  assert.equal(response.statusCode, 400);
  assert.deepEqual(response.body, {
    message: 'Failed to retrieve verified email from Google',
  });
});

test('Google auth rejects a token missing sub', async (t) => {
  setEnvironment(t, 'JWT_SECRET', 'unit-test-secret');
  setEnvironment(t, 'GOOGLE_CLIENT_ID', 'test-client-id');
  t.mock.method(OAuth2Client.prototype, 'verifyIdToken', async () => ({
    getPayload: () => ({ email: 'learner@example.com', email_verified: true }),
  }));
  const response = createResponse();

  await googleAuth({ body: { token: 'missing-sub-token' } }, response);

  assert.equal(response.statusCode, 400);
  assert.deepEqual(response.body, {
    message: 'Failed to retrieve verified email from Google',
  });
});

test('Google auth creates a new Google user without a dummy password', async (t) => {
  setEnvironment(t, 'JWT_SECRET', 'unit-test-secret');
  setEnvironment(t, 'GOOGLE_CLIENT_ID', 'test-client-id');
  t.mock.method(OAuth2Client.prototype, 'verifyIdToken', async () => ({
    getPayload: () => ({
      email: 'new-google@example.com',
      email_verified: true,
      sub: 'google-sub-new',
    }),
  }));
  t.mock.method(User, 'findOne', async () => null);
  const save = t.mock.method(User.prototype, 'save', async function () {
    return this;
  });
  const response = createResponse();

  await googleAuth({ body: { token: 'valid-google-token' } }, response);

  assert.equal(response.statusCode, 200);
  assert.equal(save.mock.calls.length, 1);
  const savedUser = save.mock.calls[0].this;
  assert.equal(savedUser.password, undefined);
  assert.equal(savedUser.googleId, 'google-sub-new');
  assert.equal(savedUser.authProvider, 'google');
  assert.deepEqual(Array.from(savedUser.providers), ['google']);
  assert.equal(savedUser.emailVerified, true);
});

test('Google auth replaces an unverified local account and unsets its password', async (t) => {
  setEnvironment(t, 'JWT_SECRET', 'unit-test-secret');
  setEnvironment(t, 'GOOGLE_CLIENT_ID', 'test-client-id');
  t.mock.method(OAuth2Client.prototype, 'verifyIdToken', async () => ({
    getPayload: () => ({
      email: 'victim@example.com',
      email_verified: true,
      sub: 'google-sub-victim',
    }),
  }));
  t.mock.method(User, 'findOne', async (query) => {
    if (query.googleId) return null;
    return {
      _id: 'local-user-1',
      email: 'victim@example.com',
      authProvider: 'local',
      providers: ['local'],
      emailVerified: false,
    };
  });
  let updateCall = null;
  t.mock.method(User, 'findByIdAndUpdate', async (id, update, options) => {
    updateCall = { id, update, options };
    return {
      _id: id,
      email: 'victim@example.com',
      googleId: 'google-sub-victim',
      authProvider: 'google',
      providers: ['google'],
      emailVerified: true,
    };
  });
  const response = createResponse();

  await googleAuth({ body: { token: 'valid-google-token' } }, response);

  assert.equal(response.statusCode, 200);
  assert.deepEqual(updateCall, {
    id: 'local-user-1',
    update: {
      $set: {
        googleId: 'google-sub-victim',
        authProvider: 'google',
        providers: ['google'],
        emailVerified: true,
      },
      $unset: { password: '' },
    },
    options: { new: true },
  });
  assert.deepEqual(response.body.user, {
    id: 'local-user-1',
    email: 'victim@example.com',
    authProvider: 'google',
    providers: ['google'],
    emailVerified: true,
  });
  assert.equal(jwt.verify(response.body.token, 'unit-test-secret').id, 'local-user-1');
});

test('Google auth preserves password when linking onto a verified local account', async (t) => {
  setEnvironment(t, 'JWT_SECRET', 'unit-test-secret');
  setEnvironment(t, 'GOOGLE_CLIENT_ID', 'test-client-id');
  t.mock.method(OAuth2Client.prototype, 'verifyIdToken', async () => ({
    getPayload: () => ({
      email: 'verified@example.com',
      email_verified: true,
      sub: 'google-sub-verified',
    }),
  }));
  let saved = false;
  const verifiedUser = {
    _id: 'verified-user-1',
    email: 'verified@example.com',
    authProvider: 'local',
    providers: ['local'],
    emailVerified: true,
    async save() {
      saved = true;
      return this;
    },
  };
  t.mock.method(User, 'findOne', async (query) => {
    if (query.googleId) return null;
    return verifiedUser;
  });
  const update = t.mock.method(User, 'findByIdAndUpdate', async () => null);
  const response = createResponse();

  await googleAuth({ body: { token: 'valid-google-token' } }, response);

  assert.equal(response.statusCode, 200);
  assert.equal(saved, true);
  assert.equal(update.mock.calls.length, 0);
  assert.deepEqual(verifiedUser.providers, ['local', 'google']);
  assert.equal(verifiedUser.googleId, 'google-sub-verified');
});

test('Google auth links googleId onto a legacy Google account without googleId', async (t) => {
  setEnvironment(t, 'JWT_SECRET', 'unit-test-secret');
  setEnvironment(t, 'GOOGLE_CLIENT_ID', 'test-client-id');
  t.mock.method(OAuth2Client.prototype, 'verifyIdToken', async () => ({
    getPayload: () => ({
      email: 'legacy@example.com',
      email_verified: true,
      sub: 'google-sub-legacy',
    }),
  }));
  let saved = false;
  const legacyUser = {
    _id: 'user-123',
    email: 'legacy@example.com',
    authProvider: 'google',
    emailVerified: false,
    async save() {
      saved = true;
      return this;
    },
  };
  t.mock.method(User, 'findOne', async (query) => {
    if (query.googleId) return null;
    return legacyUser;
  });
  const response = createResponse();

  await googleAuth({ body: { token: 'verified-google-token' } }, response);

  assert.equal(response.statusCode, 200);
  assert.equal(saved, true);
  assert.equal(legacyUser.googleId, 'google-sub-legacy');
  assert.equal(legacyUser.emailVerified, true);
  assert.deepEqual(response.body.user, {
    id: 'user-123',
    email: 'legacy@example.com',
    authProvider: 'google',
    providers: ['google'],
    emailVerified: true,
  });
  assert.equal(jwt.verify(response.body.token, 'unit-test-secret').id, 'user-123');
});

test('Google auth accepts a returning user matched by googleId', async (t) => {
  setEnvironment(t, 'JWT_SECRET', 'unit-test-secret');
  setEnvironment(t, 'GOOGLE_CLIENT_ID', 'test-client-id');
  t.mock.method(OAuth2Client.prototype, 'verifyIdToken', async () => ({
    getPayload: () => ({
      email: 'learner@example.com',
      email_verified: true,
      sub: 'google-sub-123',
    }),
  }));
  t.mock.method(User, 'findOne', async (query) => {
    assert.deepEqual(query, { googleId: 'google-sub-123' });
    return {
      _id: 'user-123',
      email: 'learner@example.com',
      googleId: 'google-sub-123',
      authProvider: 'google',
      providers: ['google'],
      emailVerified: true,
    };
  });
  const response = createResponse();

  await googleAuth({ body: { token: 'verified-google-token' } }, response);

  assert.equal(response.statusCode, 200);
  assert.deepEqual(response.body.user, {
    id: 'user-123',
    email: 'learner@example.com',
    authProvider: 'google',
    providers: ['google'],
    emailVerified: true,
  });
  assert.equal(jwt.verify(response.body.token, 'unit-test-secret').id, 'user-123');
});
