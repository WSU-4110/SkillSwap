const express = require('express');
const db = require('../db');

const router = express.Router();

// Require login
router.use((req, res, next) => {
  if (!req.session || !req.session.userId) {
    return res.status(401).json({
      message: 'Please log in first.'
    });
  }
  next();
});

// Search users by teaching skill
// NEW-04 - Search Filters
router.get('/', async (req, res) => {
  const skill = String(req.query.skill || '').trim();
  const major = req.query.major;
  const userId = req.session.userId;

  if (!skill) {
    return res.status(400).json({
      message: 'Please enter a skill to search.'
    });
  }

  // Validate optional major filter
  if (major !== undefined &&
      (typeof major !== 'string' ||
       major.trim().length === 0 ||
       major.trim().length > 100)) {
    return res.status(400).json({
      message: 'Invalid major filter.'
    });
  }

  try {
    let query = `
      SELECT DISTINCT u.id, u.name, u.major
      FROM users u
      JOIN teaching_skills t ON t.user_id = u.id
      WHERE LOWER(TRIM(t.name)) LIKE ?
        AND u.id <> ?
    `;

    const params = [
      `%${skill.toLowerCase()}%`,
      userId
    ];

    // NEW-04: Filter users by major
    if (major !== undefined) {
      query += ' AND LOWER(TRIM(u.major)) = ?';
      params.push(major.trim().toLowerCase());
    }

    query += ' ORDER BY u.name, u.id';

    const [users] = await db.execute(query, params);

    return res.json({
      users,
      message: users.length === 0
        ? 'No users found with that skill.'
        : ''
    });

  } catch (error) {
    console.error('Search error:', error.code);

    return res.status(500).json({
      message: 'Could not search users.'
    });
  }
});

module.exports = router;