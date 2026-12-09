const express = require('express');
const db = require('../db');
const router = express.Router();

router.use(async (req, res, next) => {
  const [rows] = await db.execute(
    'SELECT id FROM users WHERE id = ? AND is_admin = TRUE AND is_suspended = FALSE',
    [req.session.userId]
  );
  if (!rows.length) return res.status(403).json({ message: 'Administrator access required.' });
  next();
});

router.get('/users', async (req, res) => {
  const [users] = await db.query('SELECT id, name, is_admin AS isAdmin, is_suspended AS suspended FROM users ORDER BY id');
  res.json({ users });
});

router.get('/reports', async (req, res) => {
  const [reports] = await db.query(
    `SELECT id, reporter_id AS reporterId, reported_user_id AS reportedUserId,
            reason, status, created_at AS createdAt FROM user_reports ORDER BY id DESC`
  );
  res.json({ reports });
});

router.get('/stats', async (req, res) => {
  const [[stats]] = await db.query(
    `SELECT COUNT(*) AS totalUsers, COUNT(CASE WHEN is_suspended THEN 1 END) AS suspendedUsers,
            (SELECT COUNT(*) FROM user_reports WHERE status = 'open') AS openReports FROM users`
  );
  res.json(stats);
});

router.param('id', (req, res, next, id) => {
  if (!/^[1-9]\d*$/.test(id) || Number(id) > 2147483647) return res.status(400).json({ message: 'Invalid ID.' });
  next();
});

router.patch('/reports/:id', async (req, res) => {
  if (req.body?.status !== 'resolved') return res.status(400).json({ message: 'Use status resolved.' });
  const [result] = await db.execute("UPDATE user_reports SET status = 'resolved' WHERE id = ?", [req.params.id]);
  if (!result.affectedRows) return res.status(404).json({ message: 'Report not found.' });
  res.sendStatus(204);
});

router.patch('/users/:id', async (req, res) => {
  const suspended = req.body?.suspended;
  if (typeof suspended !== 'boolean') return res.status(400).json({ message: 'Provide a boolean suspended setting.' });
  // Advance the version before changing the flag. Reactivation never restores old sessions.
  const [result] = await db.execute(
    `UPDATE users SET session_version = session_version + IF(is_suspended <> ?, 1, 0),
            is_suspended = ? WHERE id = ? AND is_admin = FALSE`,
    [suspended, suspended, req.params.id]
  );
  if (!result.affectedRows) return res.status(404).json({ message: 'Manageable student account not found.' });
  res.sendStatus(204);
});
module.exports = router;
