const { test } = require('node:test');
const assert = require('node:assert/strict');
const db = require('../db');
const checkSession = require('../middleware/check-session');

function sessionFixture(startedAt) {
  const events = [];
  const req = { session: {
    userId: 9,
    startedAt,
    version: 2,
    destroy(callback) {
      events.push('destroy');
      callback();
    }
  } };
  const res = {
    clearCookie(name) { events.push(name); },
    status(code) { events.push(code); return this; },
    json(body) { events.push(body.message); }
  };
  const next = () => events.push('next');
  return { req, res, next, events };
}

test('expires at the absolute deadline and rejects legacy sessions missing a start time', async t => {
  const now = Date.UTC(2030, 0, 1);
  t.mock.method(Date, 'now', () => now);
  t.mock.method(db, 'execute', () => assert.fail('Expired sessions need no account lookup'));
  for (const start of [now - 8 * 3600000, undefined]) {
    const { req, res, next, events } = sessionFixture(start);
    await checkSession(req, res, next);
    assert.deepEqual(events, [
      'destroy', 'skillswap.sid', 401, 'Session ended. Please log in again.'
    ]);
  }
});

test('allows the final millisecond of a valid session', async t => {
  const now = Date.UTC(2030, 0, 1);
  t.mock.method(Date, 'now', () => now);
  const execute = t.mock.method(db, 'execute', async () => [[{ is_suspended: 0, session_version: 2 }]]);
  const { req, res, next, events } = sessionFixture(now - 8 * 3600000 + 1);
  await checkSession(req, res, next);
  assert.deepEqual(execute.mock.calls[0].arguments[1], [9]);
  assert.deepEqual(events, ['next']);
});

test('anonymous requests proceed without an account lookup', async t => {
  t.mock.method(db, 'execute', () => assert.fail('Anonymous session lookup'));
  const { req, res, next, events } = sessionFixture(undefined);
  delete req.session.userId;
  await checkSession(req, res, next);
  assert.deepEqual(events, ['next']);
});

test('passes session-store errors to Express when destruction fails', async () => {
  const error = new Error('Store unavailable');
  const { req, res, events } = sessionFixture(undefined);
  req.session.destroy = callback => callback(error);
  await checkSession(req, res, value => events.push(value));
  assert.deepEqual(events, [error]);
});
