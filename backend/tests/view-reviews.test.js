const express = require('express');
const request = require('supertest');
const db = require('../db');
const reviewRouter = require('../routes/view-reviews');

jest.mock('../db', () => ({
    query: jest.fn()
}));

function createApp(userId) {
    const app = express();
    app.use(express.json());

    app.use((req, res, next) => {
        req.session = userId ? { userId } : {};
        next();
    });

    app.use('/api/reviews', reviewRouter);
    return app;
}

beforeEach(() => {
    jest.resetAllMocks();
});

describe('FR15 View Ratings and Reviews API', () => {

    test('Rejects unauthenticated users', async () => {
        const response = await request(createApp())
            .get('/api/reviews/2');

        expect(response.status).toBe(401);
    });

    test('Rejects invalid user IDs', async () => {
        const response = await request(createApp(1))
            .get('/api/reviews/abc');

        expect(response.status).toBe(400);
    });

    test('Rejects nonexistent users', async () => {
        db.query.mockResolvedValueOnce([[]]);

        const response = await request(createApp(1))
            .get('/api/reviews/2');

        expect(response.status).toBe(404);
    });

    test('Successfully retrieves user reviews', async () => {
        db.query
            .mockResolvedValueOnce([[{ id: 2 }]])
            .mockResolvedValueOnce([[
                {
                    id: 1,
                    rating: 5,
                    comment: 'Very helpful',
                    reviewer_name: 'Student A'
                }
            ]]);

        const response = await request(createApp(1))
            .get('/api/reviews/2');

        expect(response.status).toBe(200);
        expect(response.body.totalReviews).toBe(1);
        expect(response.body.reviews[0].rating).toBe(5);
    });

    test('Calculates average rating correctly', async () => {
        db.query
            .mockResolvedValueOnce([[{ id: 2 }]])
            .mockResolvedValueOnce([[
                { rating: 5 },
                { rating: 4 },
                { rating: 3 }
            ]]);

        const response = await request(createApp(1))
            .get('/api/reviews/2');

        expect(response.status).toBe(200);
        expect(response.body.averageRating).toBe(4);
        expect(response.body.totalReviews).toBe(3);
    });

    test('Displays message when no reviews exist', async () => {
        db.query
            .mockResolvedValueOnce([[{ id: 2 }]])
            .mockResolvedValueOnce([[]]);

        const response = await request(createApp(1))
            .get('/api/reviews/2');

        expect(response.status).toBe(200);
        expect(response.body.totalReviews).toBe(0);
        expect(response.body.averageRating).toBeNull();
        expect(response.body.reviews).toEqual([]);
        expect(response.body.message).toBe(
            'No reviews available for this user.'
        );
    });

    test('Handles database errors', async () => {
        db.query.mockRejectedValueOnce(
            new Error('Database error')
        );

        const consoleSpy = jest
            .spyOn(console, 'error')
            .mockImplementation(() => {});

        try {
            const response = await request(createApp(1))
                .get('/api/reviews/2');

            expect(response.status).toBe(500);
        } finally {
            consoleSpy.mockRestore();
        }
    });
});