const express = require('express');
const db = require('../db');

const router = express.Router();

// FR15 - View Ratings and Reviews
router.get('/:userId', async (req, res) => {
    if (!req.session || !req.session.userId) {
        return res.status(401).json({
            message: 'Please log in first.'
        });
    }

    const userId = Number(req.params.userId);

    if (!Number.isInteger(userId) ||
        userId <= 0 || userId > 2147483647) {
        return res.status(400).json({
            message: 'Invalid user ID.'
        });
    }

    try {
        const [users] = await db.query(
            'SELECT id FROM users WHERE id = ?',
            [userId]
        );

        if (users.length === 0) {
            return res.status(404).json({
                message: 'User not found.'
            });
        }

        const [reviews] = await db.query(
            `SELECT r.id, r.rating, r.comment,
                    r.created_at, u.name AS reviewer_name
             FROM reviews r
             JOIN users u ON r.reviewer_id = u.id
             WHERE r.reviewed_user_id = ?
             ORDER BY r.created_at DESC, r.id DESC`,
            [userId]
        );

        const totalReviews = reviews.length;

        const averageRating = totalReviews > 0
            ? Number(
                (reviews.reduce(
                    (sum, review) => sum + review.rating, 0
                ) / totalReviews).toFixed(2)
            )
            : null;

        return res.status(200).json({
            userId,
            averageRating,
            totalReviews,
            reviews,
            message: totalReviews === 0
                ? 'No reviews available for this user.'
                : 'Reviews retrieved successfully.'
        });

    } catch (error) {
        console.error('Review retrieval error:', error);

        return res.status(500).json({
            message: 'Unable to retrieve reviews.'
        });
    }
});

module.exports = router;