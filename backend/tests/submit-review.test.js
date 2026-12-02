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
    });

    test('Rejects users outside the meeting', async () => {
        db.execute.mockResolvedValueOnce([
            [completedMeeting]
        ]);

        const response = await request(createApp(3))
            .post('/api/reviews')
            .send(validReview);

        expect(response.status).toBe(403);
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