const { test } = require('node:test');
const assert = require('node:assert/strict');
const db = require('../db');
const router = require('../routes/admin');
const routeClient = require('./helpers/route-client');

test('rejects malformed moderation changes before updating any records', async t => {
  const execute = t.mock.method(db, 'execute', async () => [[{ id: 2 }]]);
  const request = await routeClient(t, router, 2);
  for (const [path, body] of [
    ['/users/0', { suspended: true }],
    ['/users/3', { suspended: 'false' }],
    ['/reports/3', { status: 'invalid' }]
  ]) {
    const response = await request('PATCH', path, body);
    assert.equal(response.status, 400);
  }
  for (const call of execute.mock.calls) {
    assert.match(call.arguments[0], /^SELECT id FROM users/);
  }
});
