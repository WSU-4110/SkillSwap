const { test } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const express = require('express');
const db = require('../db');
const meetings = require('../routes/meetings');

test('meeting scheduling validates UTC dates and the details length before storing them', async t => {
  const execute = t.mock.method(db, 'execute', async () => [{ affectedRows: 1, insertId: 12 }]);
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
  function schedule(time, details) {
    return fetch('http://127.0.0.1:' + server.address().port + '/meetings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ swapRequestId: 3, startsAt: time, details })
    });
  }

  assert.equal((await schedule(year + '-02-30T12:00:00Z', '')).status, 400);
  assert.equal((await schedule(year + '-06-01T12:00:00', '')).status, 400);
  assert.equal((await schedule(startsAt, 'a'.repeat(501))).status, 400);
  assert.equal(execute.mock.callCount(), 0);

  const details = 'a'.repeat(500);
  const response = await schedule(startsAt, ' ' + details + ' ');
  assert.equal(response.status, 201);
  assert.deepEqual(await response.json(), { meetingId: 12 });
  assert.deepEqual(execute.mock.calls[0].arguments[1], [
    year + '-06-01 12:00:00.125', details, 3, 7, 7
  ]);
});
