const express = require('express');
const db = require('../db');
const router = express.Router();

const participant = '(s.sender_id = ? OR s.recipient_id = ?)';
const joined = 'meetings m JOIN swap_requests s ON s.id = m.swap_request_id';

function validId(id) {
  return ['string', 'number'].includes(typeof id) && /^[1-9]\d*$/.test(String(id)) && Number(id) <= 2147483647;
}

// The client submits a UTC instant so schedules survive time-zone changes.
function meetingFields(body) {
  const { startsAt, details = '' } = body || {};
  if (typeof startsAt !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{3})?Z$/.test(startsAt)) return null;
  const time = new Date(startsAt);
  if (!Number.isFinite(time.getTime()) || time.getTime() <= Date.now()) return null;
  const iso = time.toISOString();
  if (iso !== startsAt && iso.replace('.000Z', 'Z') !== startsAt) return null;
  if (typeof details !== 'string' || details.trim().length > 500) return null;
  return [iso.slice(0, -1).replace('T', ' '), details.trim()];
}

// Lock both participant accounts before checking the calendar. Requests sharing
// a participant serialize, even if they refer to different swap requests.
async function reserveTime(req, res) {
  const editing = req.method === 'PATCH';
  const id = editing ? req.params.id : req.body?.swapRequestId;
  const fields = meetingFields(req.body);
  if (!validId(id) || !fields) {
    return res.status(400).json({ message: 'Provide a valid ID, future UTC start time and up to 500 characters of details.' });
  }
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const source = editing ? joined : 'swap_requests s';
    const eligible = editing ? "m.id = ? AND m.status = 'scheduled'" : "s.id = ? AND s.status = 'accepted'";
    const user = req.session.userId;
    const [[swap]] = await conn.execute(
      `SELECT s.sender_id, s.recipient_id FROM ${source}
       WHERE ${eligible} AND ${participant} FOR UPDATE`, [Number(id), user, user]
    );
    if (!swap) {
      await conn.rollback();
      return res.status(404).json({ message: 'No eligible meeting or swap request found.' });
    }
    const people = [swap.sender_id, swap.recipient_id];
    await conn.execute('SELECT id FROM users WHERE id IN (?, ?) ORDER BY id FOR UPDATE', people);
    const [busy] = await conn.execute(
      `SELECT m.id FROM ${joined} WHERE m.starts_at = ? AND m.status = 'scheduled'
       AND m.id <> ? AND (s.sender_id IN (?, ?) OR s.recipient_id IN (?, ?)) LIMIT 1`,
      [fields[0], editing ? Number(id) : 0, ...people, ...people]
    );
    if (busy.length) {
      await conn.rollback();
      return res.status(409).json({ message: 'A participant already has a meeting at this time.' });
    }
    const sql = editing ? 'UPDATE meetings SET starts_at = ?, details = ? WHERE id = ?'
      : 'INSERT INTO meetings (starts_at, details, swap_request_id) VALUES (?, ?, ?)';
    const [result] = await conn.execute(sql, [...fields, Number(id)]);
    await conn.commit();
    if (editing) return res.sendStatus(204);
    return res.status(201).json({ meetingId: result.insertId });
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}

router.post('/', reserveTime);
router.patch('/:id', reserveTime);

router.get('/', async (req, res) => {
  const user = req.session.userId;
  const [meetings] = await db.execute(
    `SELECT m.id, m.swap_request_id AS swapRequestId, m.status, m.details,
            CONCAT(LEFT(DATE_FORMAT(m.starts_at, '%Y-%m-%dT%H:%i:%s.%f'), 23), 'Z') AS startsAt,
            s.sender_id AS senderId, s.recipient_id AS recipientId
     FROM ${joined} WHERE ${participant} ORDER BY m.starts_at, m.id`, [user, user]
  );
  res.json({ meetings });
});

async function changeScheduled(req, res, assignment, values, condition = '') {
  const user = req.session.userId;
  const [result] = await db.execute(
    `UPDATE ${joined} SET ${assignment} WHERE m.id = ? AND ${participant}
     AND m.status = 'scheduled' ${condition}`, [...values, Number(req.params.id), user, user]
  );
  if (!result.affectedRows) return res.status(404).json({ message: 'No eligible meeting found.' });
  res.sendStatus(204);
}

for (const [action, status] of [['cancel', 'cancelled'], ['complete', 'completed']]) {
  router.patch('/:id/' + action, async (req, res) => {
    if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid meeting ID.' });
    await changeScheduled(req, res, 'm.status = ?', [status],
      action === 'complete' ? 'AND m.starts_at <= UTC_TIMESTAMP(3)' : '');
  });
}
router.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  console.error('Meeting operation failed:', error.code || error.name);
  res.status(500).json({ message: 'Unable to complete the meeting request. Please try again.' });
});

module.exports = router;
