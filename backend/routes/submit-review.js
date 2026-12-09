
const express = require('express');
const db = require('../db');

const {
    isValidMeetingId,
    isValidRating,
    isValidComment
} = require('../utils/review-validation');

const router = express.Router();

// Submit a rating and review after a completed meeting
router.post('/', async (req, res) => {

    // Check authentication
    if (!req.session || !req.session.userId) {
        return res.status(401).json({
            message: 'Please log in first.'
        });
    }

    const reviewerId = Number(req.session.userId);
    const { meetingId, rating, comment } = req.body || {};

    // Validate submitted information
    if (!isValidMeetingId(meetingId) ||
        !isValidRating(rating) ||
        !isValidComment(comment)) {
        return res.status(400).json({
            message: 'Invalid meeting ID, rating, or review.'
        });
    }

    try {

        // Find the meeting and its participants
        const [meetings] = await db.execute(
            `SELECT m.id, m.status,
                    s.sender_id, s.recipient_id
             FROM meetings m
             JOIN swap_requests s
                 ON m.swap_request_id = s.id
             WHERE m.id = ?`,
            [meetingId]
        );

        if (meetings.length === 0) {
            return res.status(404).json({
                message: 'Meeting not found.'
            });
        }

        const meeting = meetings[0];

        // Verify meeting participation
        if (reviewerId !== meeting.sender_id &&
            reviewerId !== meeting.recipient_id) {
            return res.status(404).json({
                message: 'Meeting not found.'
            });
        }

        // Only completed meetings can be reviewed
        if (meeting.status !== 'completed') {
            return res.status(403).json({
                message: 'You can only review completed meetings.'
            });
        }

        // Identify the other participant
        const reviewedUserId =
            reviewerId === meeting.sender_id
                ? meeting.recipient_id
                : meeting.sender_id;

        // Prevent self-reviews
        if (reviewerId === reviewedUserId) {
            return res.status(400).json({
                message: 'You cannot review yourself.'
            });
        }

        // Check for an existing review
        const [existingReviews] = await db.execute(
            `SELECT id FROM reviews
             WHERE meeting_id = ?
             AND reviewer_id = ?`,
            [meetingId, reviewerId]
        );

        if (existingReviews.length > 0) {
            return res.status(409).json({
                message: 'You already reviewed this meeting.'
            });
        }

        // Save the review
        const [result] = await db.execute(
            `INSERT INTO reviews
             (meeting_id, reviewer_id,
              reviewed_user_id, rating, comment)
             VALUES (?, ?, ?, ?, ?)`,
            [
                meetingId,
                reviewerId,
                reviewedUserId,
                rating,
                comment.trim()
            ]
        );

        return res.status(201).json({
            message: 'Review submitted successfully.',
            reviewId: result.insertId
        });

    } catch (error) {

        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                message: 'You already reviewed this meeting.'
            });
        }

        console.error('Review submission failed.');

        return res.status(500).json({
            message: 'Unable to save review. Please try again.'
        });
    }
});

// Retrieve meetings already reviewed by the signed-in user.
router.get('/reviewed-meetings', async (req, res) => {
    if (!req.session || !req.session.userId) {
        return res.status(401).json({
            message: 'Please log in first.'
        });
    }

    try {
        const [reviews] = await db.execute(
            'SELECT meeting_id FROM reviews WHERE reviewer_id = ?',
            [req.session.userId]
        );

        return res.status(200).json({
            meetingIds: reviews.map(review => review.meeting_id)
        });
    } catch (error) {
        console.error('Review retrieval failed.');

        return res.status(500).json({
            message: 'Unable to retrieve reviewed meetings.'
        });
    }
});

module.exports = router;
