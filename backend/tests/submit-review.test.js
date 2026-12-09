
const express = require('express');
const request = require('supertest');
const db = require('../db');
const reviewRouter = require('../routes/submit-review');

jest.mock('../db', () => ({
    execute: jest.fn()
}));

function createApp(userId = null) {
    const app = express();

    app.use(express.json());

    app.use((req, res, next) => {
        req.session = userId ? { userId } : {};
        next();
    });

    app.use('/api/reviews', reviewRouter);

    return app;
}

const validReview = {
    meetingId: 1,
    rating: 5,
    comment: 'Great experience!'
};

const completedMeeting = {
    id: 1,
    status: 'completed',
    sender_id: 1,
    recipient_id: 2
};

beforeEach(() => {
    db.execute.mockReset();
});

describe('FR14 Submit Rating and Review API', () => {

    test('Rejects unauthenticated users', async () => {
        const response = await request(createApp())
            .post('/api/reviews')
            .send(validReview);

        expect(response.status).toBe(401);
        expect(db.execute).not.toHaveBeenCalled();
    });

    test('Rejects invalid ratings', async () => {
        const response = await request(createApp(1))
            .post('/api/reviews')
            .send({ ...validReview, rating: 6 });

        expect(response.status).toBe(400);
        expect(db.execute).not.toHaveBeenCalled();
    });

    test('Rejects nonexistent meetings', async () => {
        db.execute.mockResolvedValueOnce([[]]);

        const response = await request(createApp(1))
            .post('/api/reviews')
            .send(validReview);

        expect(response.status).toBe(404);
        expect(response.body.message).toBe('Meeting not found.');
    });

    test('Rejects users outside the meeting', async () => {
        db.execute.mockResolvedValueOnce([
            [completedMeeting]
        ]);

        const response = await request(createApp(3))
            .post('/api/reviews')
            .send(validReview);

        expect(response.status).toBe(404);
        expect(response.body.message).toBe('Meeting not found.');
        expect(db.execute).toHaveBeenCalledTimes(1);
    });

    test('Rejects incomplete meetings', async () => {
        db.execute.mockResolvedValueOnce([[
            { ...completedMeeting, status: 'scheduled' }
        ]]);

        const response = await request(createApp(1))
            .post('/api/reviews')
            .send(validReview);

        expect(response.status).toBe(403);
    });

    test('Rejects duplicate reviews', async () => {
        db.execute
            .mockResolvedValueOnce([[completedMeeting]])
            .mockResolvedValueOnce([[{ id: 10 }]]);

        const response = await request(createApp(1))
            .post('/api/reviews')
            .send(validReview);

        expect(response.status).toBe(409);
    });

    test('Handles duplicate errors during insertion', async () => {
        const duplicateError = new Error('Duplicate review');
        duplicateError.code = 'ER_DUP_ENTRY';

        db.execute
            .mockResolvedValueOnce([[completedMeeting]])
            .mockResolvedValueOnce([[]])
            .mockRejectedValueOnce(duplicateError);

        const response = await request(createApp(1))
            .post('/api/reviews')
            .send(validReview);

        expect(response.status).toBe(409);
        expect(db.execute).toHaveBeenCalledTimes(3);
    });

    test('Successfully submits a valid review', async () => {
        db.execute
            .mockResolvedValueOnce([[completedMeeting]])
            .mockResolvedValueOnce([[]])
            .mockResolvedValueOnce([{ insertId: 10 }]);

        const response = await request(createApp(1))
            .post('/api/reviews')
            .send(validReview);

        expect(response.status).toBe(201);
        expect(response.body.reviewId).toBe(10);

        expect(db.execute).toHaveBeenNthCalledWith(
            3,
            expect.stringContaining('INSERT INTO reviews'),
            [1, 1, 2, 5, 'Great experience!']
        );
    });

    test('Recipient can successfully submit a review', async () => {
        db.execute
            .mockResolvedValueOnce([[completedMeeting]])
            .mockResolvedValueOnce([[]])
            .mockResolvedValueOnce([{ insertId: 11 }]);

        const response = await request(createApp(2))
            .post('/api/reviews')
            .send(validReview);

        expect(response.status).toBe(201);
        expect(response.body.reviewId).toBe(11);

        expect(db.execute).toHaveBeenNthCalledWith(
            3,
            expect.stringContaining('INSERT INTO reviews'),
            [1, 2, 1, 5, 'Great experience!']
        );
    });

    test('Handles database errors', async () => {
        const consoleSpy = jest
            .spyOn(console, 'error')
            .mockImplementation(() => {});

        db.execute.mockRejectedValueOnce(
            new Error('Database error')
        );

        try {
            const response = await request(createApp(1))
                .post('/api/reviews')
                .send(validReview);

            expect(response.status).toBe(500);
        } finally {
            consoleSpy.mockRestore();
        }
    });

});


describe('FR14 Retrieve Previously Reviewed Meetings API', () => {

    test('Rejects unauthenticated users', async () => {
        const response = await request(createApp())
            .get('/api/reviews/reviewed-meetings');

        expect(response.status).toBe(401);
        expect(db.execute).not.toHaveBeenCalled();
    });

    test('Returns previously reviewed meeting IDs', async () => {
        db.execute.mockResolvedValueOnce([[
            { meeting_id: 1 },
            { meeting_id: 3 }
        ]]);

        const response = await request(createApp(1))
            .get('/api/reviews/reviewed-meetings');

        expect(response.status).toBe(200);
        expect(response.body.meetingIds).toEqual([1, 3]);
    });

    test('Returns an empty array when no reviews exist', async () => {
        db.execute.mockResolvedValueOnce([[]]);

        const response = await request(createApp(1))
            .get('/api/reviews/reviewed-meetings');

        expect(response.status).toBe(200);
        expect(response.body.meetingIds).toEqual([]);
    });

    test('Queries reviews only for the signed-in user', async () => {
        db.execute.mockResolvedValueOnce([[
            { meeting_id: 5 }
        ]]);

        const response = await request(createApp(2))
            .get('/api/reviews/reviewed-meetings?reviewerId=1');

        expect(response.status).toBe(200);

        expect(db.execute).toHaveBeenCalledWith(
            'SELECT meeting_id FROM reviews WHERE reviewer_id = ?',
            [2]
        );

        expect(db.execute).toHaveBeenCalledTimes(1);
    });

    test('Handles database errors without exposing details', async () => {
        const consoleSpy = jest
            .spyOn(console, 'error')
            .mockImplementation(() => {});

        db.execute.mockRejectedValueOnce(
            new Error('Database error')
        );

        try {
            const response = await request(createApp(1))
                .get('/api/reviews/reviewed-meetings');

            expect(response.status).toBe(500);
            expect(response.body.message).toBe(
                'Unable to retrieve reviewed meetings.'
            );
        } finally {
            consoleSpy.mockRestore();
        }
    });

});

