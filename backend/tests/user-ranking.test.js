const express = require('express');
const request = require('supertest');
const db = require('../db');
const rankingRouter = require('../routes/user-ranking');

jest.mock('../db', () => ({
    query: jest.fn()
}));

function createApp(userId) {
    const app = express();

    app.use((req, res, next) => {
        req.session = userId ? { userId } : {};
        next();
    });

    app.use('/api/rankings', rankingRouter);
    return app;
}

beforeEach(() => {
    jest.resetAllMocks();
});

describe('User Ranking API', () => {

    test('Rejects unauthenticated users', async () => {
        const response = await request(createApp())
            .get('/api/rankings');

        expect(response.status).toBe(401);
    });

    test('Successfully retrieves ranked users', async () => {
        db.query.mockResolvedValueOnce([[
            {
                id: 2,
                name: 'Student A',
                major: 'Computer Science',
                averageRating: '5.00',
                totalReviews: 10
            }
        ]]);

        const response = await request(createApp(1))
            .get('/api/rankings');

        expect(response.status).toBe(200);
        expect(response.body.rankings.length).toBe(1);
        expect(response.body.rankings[0].name)
            .toBe('Student A');
    });

    test('Assigns ranking positions correctly', async () => {
        db.query.mockResolvedValueOnce([[
            { id: 2, averageRating: 5, totalReviews: 10 },
            { id: 3, averageRating: 4, totalReviews: 8 },
            { id: 4, averageRating: 3, totalReviews: 5 }
        ]]);

        const response = await request(createApp(1))
            .get('/api/rankings');

        expect(response.body.rankings.map(u => u.rank))
            .toEqual([1, 2, 3]);
    });

    test('Requests correct database ranking order', async () => {
        db.query.mockResolvedValueOnce([[]]);

        await request(createApp(1))
            .get('/api/rankings');

        expect(db.query).toHaveBeenCalledWith(
            expect.stringMatching(
                /ORDER BY AVG\(r\.rating\) DESC,\s*totalReviews DESC,\s*u\.id ASC/
            )
        );
    });

    test('Converts ratings and review counts to numbers', async () => {
        db.query.mockResolvedValueOnce([[
            {
                id: 2,
                averageRating: '4.50',
                totalReviews: '8'
            }
        ]]);

        const response = await request(createApp(1))
            .get('/api/rankings');

        expect(response.body.rankings[0].averageRating)
            .toBe(4.5);
        expect(response.body.rankings[0].totalReviews)
            .toBe(8);
    });

    test('Handles empty rankings', async () => {
        db.query.mockResolvedValueOnce([[]]);

        const response = await request(createApp(1))
            .get('/api/rankings');

        expect(response.status).toBe(200);
        expect(response.body.rankings).toEqual([]);
        expect(response.body.message)
            .toBe('No ranked users available.');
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
                .get('/api/rankings');

            expect(response.status).toBe(500);
        } finally {
            consoleSpy.mockRestore();
        }
    });
});