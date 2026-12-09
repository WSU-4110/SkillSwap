const express = require('express');
const db = require('../db');
const router = express.Router();

router.post('/', async (req, res) => {
  const { reportedUserId, reason } = req.body || {};
  if (!Number.isInteger(reportedUserId) || reportedUserId <= 0 || reportedUserId > 2147483647 ||
      reportedUserId === req.session.userId || typeof reason !== 'string' ||
      !reason.trim() || reason.trim().length > 500) {
    return res.status(400).json({ message: 'Select another user and provide a reason of 1–500 characters.' });
  }
  const [result] = await db.execute(
    'INSERT INTO user_reports (reporter_id, reported_user_id, reason) SELECT ?, id, ? FROM users WHERE id = ?',
    [req.session.userId, reason.trim(), reportedUserId]
  );
  if (!result.affectedRows) return res.status(404).json({ message: 'User not found.' });
  res.status(201).json({ reportId: result.insertId });
});
module.exports = router;
