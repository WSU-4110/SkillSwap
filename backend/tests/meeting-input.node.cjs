const { test } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const express = require('express');
const db = require('../db');
const meetings = require('../routes/meetings');

test('meeting scheduling validates UTC dates and the details length before storing them', async t => {
  const conn = {
    async beginTransaction() {}, async commit() {}, async rollback() {}, release() {},
    async execute(sql) {
      if (sql.startsWith('SELECT s.sender_id')) return [[{ sender_id: 7, recipient_id: 9 }]];
      if (sql.startsWith('SELECT')) return [[]];
      return [{ insertId: 12 }];
    }
  };
  const execute = t.mock.method(conn, 'execute');
  const connect = t.mock.method(db, 'getConnection', async () => conn);
  const app = express();
  app.use(express.json());
  app.use('/meetings', (req, res, next) => {
    req.session = { userId: 7 };
    next();
  }, meetings);
  const server = app.listen(0, '127.0.0.1');
  t.after(() => new Promise(resolve => server.close(resolve)));
  await once(server, 'listening');

  const year = new Date().getUTCFullYear() + 1;
  const startsAt = year + '-06-01T12:00:00.125Z';
  function schedule(time, details, id = 3, method = 'POST') {
    return fetch('http://127.0.0.1:' + server.address().port + (method === 'PATCH' ? '/meetings/3' : '/meetings'), {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ swapRequestId: id, startsAt: time, details })
    });
  }

  assert.equal((await schedule(year + '-02-30T12:00:00Z', '')).status, 400);
  assert.equal((await schedule(year + '-06-01T12:00:00', '')).status, 400);
  assert.equal((await schedule(startsAt, 'a'.repeat(501))).status, 400);
  assert.equal((await schedule(startsAt, '', [3])).status, 400);
  for (const method of ['POST', 'PATCH']) {
    assert.equal((await schedule('2000-01-01T00:00:00Z', '', 3, method)).status, 400);
    assert.equal((await schedule(startsAt, 'a'.repeat(501), 3, method)).status, 400);
  }
  assert.equal(connect.mock.callCount(), 0);

  const details = 'a'.repeat(500);
  const response = await schedule(startsAt, ' ' + details + ' ');
  assert.equal(response.status, 201);
  assert.deepEqual(await response.json(), { meetingId: 12 });
  assert.deepEqual(execute.mock.calls.at(-1).arguments[1], [
    year + '-06-01 12:00:00.125', details, 3
  ]);
  connect.mock.mockImplementation(async () => { throw new Error('Offline'); });
  const offline = await schedule(startsAt, '');
  assert.equal(offline.status, 500);
  assert.match((await offline.json()).message, /try again/i);
});
