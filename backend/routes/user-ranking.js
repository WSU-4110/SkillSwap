const express = require('express');
const db = require('../db');

const router = express.Router();

// User Ranking API
router.get('/', async (req, res) => {
    if (!req.session || !req.session.userId) {
        return res.status(401).json({
            message: 'Please log in first.'
        });
    }

    try {
        const [users] = await db.query(`
            SELECT
                u.id,
                u.name,
                u.major,
                ROUND(AVG(r.rating), 2) AS averageRating,
                COUNT(r.id) AS totalReviews
            FROM users u
            JOIN reviews r
                ON u.id = r.reviewed_user_id
            GROUP BY u.id, u.name, u.major
            ORDER BY AVG(r.rating) DESC,
                     totalReviews DESC,
                     u.id ASC
        `);

        const rankings = users.map((user, index) => ({
            rank: index + 1,
            id: user.id,
            name: user.name,
            major: user.major,
            averageRating: Number(user.averageRating),
            totalReviews: Number(user.totalReviews)
        }));

        return res.status(200).json({
            rankings,
            message: rankings.length === 0
                ? 'No ranked users available.'
                : 'User rankings retrieved successfully.'
        });

    } catch (error) {
        console.error('User ranking error:', error);

        return res.status(500).json({
            message: 'Unable to retrieve user rankings.'
        });
    }
});

module.exports = router;