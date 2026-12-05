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

router.post('/', async (req, res) => {
  const id = req.body?.swapRequestId;
  const fields = meetingFields(req.body);
  if (!validId(id) || !fields) return res.status(400).json({ message: 'Provide a swap request, future UTC start time and up to 500 characters of details.' });
  const user = req.session.userId;
  const [result] = await db.execute(
    `INSERT INTO meetings (starts_at, details, swap_request_id)
     SELECT ?, ?, s.id FROM swap_requests s WHERE s.id = ? AND s.status = 'accepted' AND ${participant}`,
    [...fields, Number(id), user, user]
  );
  if (!result.affectedRows) return res.status(404).json({ message: 'Accepted swap request not found.' });
  res.status(201).json({ meetingId: result.insertId });
});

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

router.patch('/:id', async (req, res) => {
  const fields = meetingFields(req.body);
  if (!fields || !validId(req.params.id)) return res.status(400).json({ message: 'Invalid meeting ID or meeting details.' });
  await changeScheduled(req, res, 'm.starts_at = ?, m.details = ?', fields);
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
module.exports = router;
