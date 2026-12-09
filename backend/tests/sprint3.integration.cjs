const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');
const { readFile } = require('node:fs/promises');
const path = require('node:path');
const { once } = require('node:events');
const mysql = require('mysql2/promise');

describe('Sprint 3 HTTP API with MySQL', { concurrency: false }, () => {
  const schema = 'skillswap_test_' + randomBytes(8).toString('hex');
  const password = randomBytes(16).toString('hex');
  let setup, db, server, url, student, partner, admin, outsider, swapId;
  let created = false;

  async function call(method, route, cookie, body) {
    const headers = { 'Content-Type': 'application/json' };
    if (cookie) headers.Cookie = cookie;
    return fetch(url + route, { method, headers, body: body && JSON.stringify(body) });
  }

  async function register(name) {
    const email = name + '@example.test';
    const res = await call('POST', '/register', null, { name, email, password });
    assert.equal(res.status, 201);
    return { email, id: (await res.json()).user.id, cookie: res.headers.get('set-cookie').split(';')[0] };
  }

  before(async () => {
    // Create a unique DB on a local test server. Never migrate an existing schema.
    process.env.DB_HOST = '127.0.0.1';
    process.env.DB_PORT = process.env.TEST_MYSQL_PORT || '3306';
    process.env.DB_USER = process.env.TEST_MYSQL_USER || 'root';
    process.env.DB_PASSWORD = process.env.TEST_MYSQL_PASSWORD || '';
    process.env.DB_NAME = schema;
    process.env.SESSION_SECRET = randomBytes(32).toString('hex');
    setup = await mysql.createConnection({
      host: process.env.DB_HOST, port: Number(process.env.DB_PORT), user: process.env.DB_USER,
      password: process.env.DB_PASSWORD, multipleStatements: true
    });
    await setup.query('CREATE DATABASE ' + schema);
    created = true;
    await setup.changeUser({ database: schema });
    for (const name of ['schema', 'add-swap-requests', 'add-meetings', 'add-user-reports', 'add-admin-management']) {
      const sql = await readFile(path.join(__dirname, '../../database', name + '.sql'), 'utf8');
      await setup.query(sql.replace(/CREATE DATABASE IF NOT EXISTS skillswap[^;]*;|USE skillswap;/gi, ''));
    }
    const app = require('../server');
    db = require('../db');
    server = app.listen(0, '127.0.0.1');
    await once(server, 'listening');
    url = 'http://127.0.0.1:' + server.address().port + '/api';
    student = await register('Student');
    partner = await register('Partner');
    outsider = await register('Observer');
    admin = await register('Admin');
    await setup.execute('UPDATE users SET is_admin=TRUE WHERE id=?', [admin.id]);
    const [swap] = await setup.execute("INSERT INTO swap_requests(sender_id,recipient_id,status) VALUES(?,?,'accepted')", [student.id, partner.id]);
    swapId = swap.insertId;
  });

  after(async () => {
    if (server) await new Promise(resolve => server.close(resolve));
    if (db) await db.end();
    if (created) await setup.query('DROP DATABASE ' + schema);
    if (setup) await setup.end();
  });

  it('schedules, lists, reschedules, completes and cancels participant meetings', async () => {
    const startsAt = new Date(Date.now() + 86400000).toISOString();
    const body = { swapRequestId: swapId, startsAt, details: 'Library' };
    assert.equal((await call('POST', '/meetings', null, body)).status, 401);
    assert.equal((await call('POST', '/meetings', outsider.cookie, body)).status, 404);
    assert.equal((await call('POST', '/meetings', student.cookie, { ...body, startsAt: 'invalid' })).status, 400);
    const attempts = await Promise.all([
      call('POST', '/meetings', student.cookie, body),
      call('POST', '/meetings', partner.cookie, body)
    ]);
    assert.deepEqual(attempts.map(r => r.status).sort(), [201, 409]);
    const res = attempts.find(r => r.status === 201);
    const { meetingId } = await res.json();
    const route = '/meetings/' + meetingId;
    const list = await (await call('GET', '/meetings', partner.cookie)).json();
    assert.equal(list.meetings[0].startsAt, startsAt);
    assert.equal(list.meetings[0].details, 'Library');
    assert.deepEqual((await (await call('GET', '/meetings', outsider.cookie)).json()).meetings, []);
    assert.equal((await call('PATCH', route, outsider.cookie, body)).status, 404);
    assert.equal((await call('PATCH', route + '/cancel', outsider.cookie)).status, 404);
    const [otherSwap] = await setup.execute(
      "INSERT INTO swap_requests(sender_id,recipient_id,status) VALUES(?,?,'accepted')",
      [outsider.id, partner.id]
    );
    const sharedPartner = { ...body, swapRequestId: otherSwap.insertId };
    assert.equal((await call('POST', '/meetings', outsider.cookie, sharedPartner)).status, 409);
    const later = new Date(Date.now() + 172800000).toISOString();
    const other = await call('POST', '/meetings', outsider.cookie, { ...sharedPartner, startsAt: later });
    assert.equal(other.status, 201);
    assert.equal((await call('PATCH', route, student.cookie, { startsAt: later })).status, 409);
    assert.equal((await call('PATCH', route, partner.cookie, { startsAt, details: 'Lab' })).status, 204);
    assert.equal((await call('PATCH', route + '/complete', student.cookie)).status, 404);
    await setup.execute('UPDATE meetings SET starts_at=UTC_TIMESTAMP() - INTERVAL 1 HOUR WHERE id=?', [meetingId]);
    assert.equal((await call('PATCH', route + '/complete', student.cookie)).status, 204);
    assert.equal((await call('PATCH', route + '/cancel', partner.cookie)).status, 404);
    const second = await (await call('POST', '/meetings', partner.cookie, body)).json();
    assert.equal((await call('PATCH', '/meetings/' + second.meetingId + '/cancel', student.cookie)).status, 204);
  });

  it('accepts a valid report and lets only administrators read and resolve it', async () => {
    const report = { reportedUserId: partner.id, reason: 'Repeated unwanted contact' };
    assert.equal((await call('POST', '/reports', null, report)).status, 401);
    assert.equal((await call('POST', '/reports', student.cookie, { ...report, reason: ' ' })).status, 400);
    assert.equal((await call('POST', '/reports', student.cookie, { ...report, reportedUserId: student.id })).status, 400);
    const response = await call('POST', '/reports', student.cookie, report);
    assert.equal(response.status, 201);
    const { reportId } = await response.json();
    assert.equal((await call('GET', '/admin/reports', student.cookie)).status, 403);
    const reports = await (await call('GET', '/admin/reports', admin.cookie)).json();
    assert.equal(reports.reports[0].reporterId, student.id);
    assert.equal((await (await call('GET', '/admin/stats', admin.cookie)).json()).openReports, 1);
    assert.equal((await call('PATCH', '/admin/reports/' + reportId, admin.cookie, { status: 'resolved' })).status, 204);
    assert.equal((await (await call('GET', '/admin/stats', admin.cookie)).json()).openReports, 0);
  });

  it('suspends and reactivates a student without restoring old sessions', async () => {
    const route = '/admin/users/' + outsider.id;
    const credentials = { email: outsider.email, password };
    assert.equal((await call('PATCH', route, student.cookie, { suspended: true })).status, 403);
    assert.equal((await call('PATCH', route, admin.cookie, { suspended: true })).status, 204);
    assert.equal((await call('POST', '/login', null, credentials)).status, 403);
    assert.equal((await call('PATCH', route, admin.cookie, { suspended: false })).status, 204);
    assert.equal((await call('GET', '/session', outsider.cookie)).status, 401);
    assert.equal((await call('POST', '/login', null, credentials)).status, 200);
    assert.equal((await call('PATCH', '/admin/users/' + admin.id, admin.cookie, { suspended: true })).status, 404);
  });

  it('ends idle sessions after one hour and active sessions after eight hours', async t => {
    const idle = await register('Idle');
    const active = await register('Active');
    const start = Date.now();
    t.mock.timers.enable({ apis: ['Date'], now: start });
    for (let minutes = 30; minutes <= 450; minutes += 30) {
      t.mock.timers.setTime(start + minutes * 60000);
      assert.equal((await call('GET', '/session', active.cookie)).status, 200);
    }
    assert.equal((await call('GET', '/session', idle.cookie)).status, 401);
    t.mock.timers.setTime(start + 480 * 60000 + 1);
    assert.equal((await call('GET', '/session', active.cookie)).status, 401);
  });

  it('returns session status, sets cookie flags and rejects a logged-out session', async () => {
    const res = await call('GET', '/session', student.cookie);
    assert.equal(res.status, 200);
    const session = await res.json();
    assert.equal(session.userId, student.id);
    assert.ok(session.absoluteExpiresAt > Date.now());
    assert.match(res.headers.get('set-cookie'), /HttpOnly/);
    assert.match(res.headers.get('set-cookie'), /SameSite=Lax/);
    assert.equal((await call('POST', '/logout', student.cookie)).status, 200);
    assert.equal((await call('GET', '/session', student.cookie)).status, 401);
  });
});
