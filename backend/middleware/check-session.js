const db = require('../db');

function endSession(req, res, next) {
  req.session.destroy(error => {
    if (error) return next(error);
    res.clearCookie('skillswap.sid', { path: '/' });
    res.status(401).json({ message: 'Session ended. Please log in again.' });
  });
}

module.exports = async function checkSession(req, res, next) {
  const { userId, startedAt, version = 0 } = req.session;
  if (!userId) return next();
  const lifetime = 8 * 60 * 60 * 1000;
  if (!Number.isFinite(startedAt) || Date.now() - startedAt >= lifetime) {
    return endSession(req, res, next);
  }
  const [[account]] = await db.execute(
    'SELECT is_suspended, session_version FROM users WHERE id = ?', [userId]
  );
  if (!account || account.is_suspended || account.session_version !== version) {
    return endSession(req, res, next);
  }
  next();
};
