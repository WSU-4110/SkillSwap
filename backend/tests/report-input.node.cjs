const { test } = require('node:test');
const assert = require('node:assert/strict');
const db = require('../db');
const router = require('../routes/user-reports');
const routeClient = require('./helpers/route-client');

test('rejects invalid targets and reasons before inserting a report', async t => {
  const execute = t.mock.method(db, 'execute', () => assert.fail('Unexpected insert'));
  const request = await routeClient(t, router, 4);
  const invalidReports = [
    { reportedUserId: 4, reason: 'Self report' },
    { reportedUserId: 0, reason: 'No target' },
    { reportedUserId: 2147483648, reason: 'Outside the ID range' },
    { reportedUserId: '7', reason: 'Wrong type' },
    { reportedUserId: 7, reason: '   ' },
    { reportedUserId: 7, reason: 'x'.repeat(501) },
    { reportedUserId: 7, reason: null }
  ];
  for (const report of invalidReports) {
    const response = await request('POST', '/', report);
    assert.equal(response.status, 400);
  }
  assert.equal(execute.mock.callCount(), 0);
});

test('uses the signed-in reporter and trims a maximum-length reason', async t => {
  const execute = t.mock.method(db, 'execute', async () => [{ affectedRows: 1, insertId: 23 }]);
  const request = await routeClient(t, router, 4);
  const reason = 'a'.repeat(500);
  const response = await request('POST', '/', {
    reporterId: 99,
    reportedUserId: 7,
    reason: ' ' + reason + ' '
  });
  assert.equal(response.status, 201);
  assert.deepEqual(await response.json(), { reportId: 23 });
  assert.deepEqual(execute.mock.calls[0].arguments[1], [4, reason, 7]);
});

test('returns a missing-user response when the insert finds no recipient', async t => {
  t.mock.method(db, 'execute', async () => [{ affectedRows: 0 }]);
  const request = await routeClient(t, router, 4);
  const response = await request('POST', '/', { reportedUserId: 7, reason: 'Spam' });
  assert.equal(response.status, 404);
  assert.deepEqual(await response.json(), { message: 'User not found.' });
});
