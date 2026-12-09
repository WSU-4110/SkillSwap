const express = require('express');
const db = require('../db');

const router = express.Router();

// FR15 - View Ratings and Reviews
// NEW-04 - Review Filters and Sorting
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

    const { rating, sort = 'newest' } = req.query;

    if (rating !== undefined &&
        (typeof rating !== 'string' || !/^[1-5]$/.test(rating))) {
        return res.status(400).json({
            message: 'Rating must be between 1 and 5.'
        });
    }

    if (!['newest', 'oldest'].includes(sort)) {
        return res.status(400).json({
            message: 'Invalid sorting option.'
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
                    (sum, review) => sum + Number(review.rating), 0
                ) / totalReviews).toFixed(2)
            )
            : null;

        // NEW-04: Filter reviews by rating
        let filteredReviews = [...reviews];

        if (rating !== undefined) {
            filteredReviews = filteredReviews.filter(
                review => Number(review.rating) === Number(rating)
            );
        }

        // NEW-04: Sort reviews by date
        if (sort === 'oldest') {
            filteredReviews.reverse();
        }

        return res.status(200).json({
            userId,
            averageRating,
            totalReviews,
            reviews: filteredReviews,
            message: totalReviews === 0
                ? 'No reviews available for this user.'
                : filteredReviews.length === 0
                    ? 'No reviews match the selected rating.'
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