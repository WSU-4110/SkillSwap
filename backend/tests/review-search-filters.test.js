const express = require('express');
const request = require('supertest');
const db = require('../db');

jest.mock('../db', () => ({
    query: jest.fn(),
    execute: jest.fn()
}));

const reviewRoutes = require('../routes/view-reviews');
const searchRoutes = require('../routes/search-users');

function createApp() {
    const app = express();

    app.use(express.json());

    app.use((req, res, next) => {
        req.session = { userId: 1 };
        next();
    });

    app.use('/api/reviews', reviewRoutes);
    app.use('/api/search', searchRoutes);

    return app;
}

const reviews = [
    {
        id: 3,
        rating: 5,
        comment: 'Excellent',
        created_at: '2026-12-03'
    },
    {
        id: 2,
        rating: 3,
        comment: 'Good',
        created_at: '2026-12-02'
    },
    {
        id: 1,
        rating: 4,
        comment: 'Very good',
        created_at: '2026-12-01'
    }
];

function mockReviews() {
    db.query
        .mockResolvedValueOnce([[{ id: 2 }]])
        .mockResolvedValueOnce([reviews]);
}

beforeEach(() => {
    jest.resetAllMocks();
});

describe('NEW-04 Review Filters', () => {

    test('Filters reviews by rating', async () => {
        mockReviews();

        const response = await request(createApp())
            .get('/api/reviews/2?rating=5');

        expect(response.status).toBe(200);
        expect(response.body.reviews).toHaveLength(1);
        expect(response.body.reviews[0].rating).toBe(5);
    });

    test('Sorts reviews by oldest first', async () => {
        mockReviews();

        const response = await request(createApp())
            .get('/api/reviews/2?sort=oldest');

        expect(response.status).toBe(200);
        expect(response.body.reviews.map(r => r.id))
            .toEqual([1, 2, 3]);
    });

    test('Sorts reviews by newest first', async () => {
        mockReviews();

        const response = await request(createApp())
            .get('/api/reviews/2?sort=newest');

        expect(response.status).toBe(200);
        expect(response.body.reviews.map(r => r.id))
            .toEqual([3, 2, 1]);
    });

    test('Rejects invalid rating', async () => {
        const response = await request(createApp())
            .get('/api/reviews/2?rating=6');

        expect(response.status).toBe(400);
        expect(db.query).not.toHaveBeenCalled();
    });

    test('Rejects invalid sorting option', async () => {
        const response = await request(createApp())
            .get('/api/reviews/2?sort=invalid');

        expect(response.status).toBe(400);
        expect(db.query).not.toHaveBeenCalled();
    });

    test('Handles no matching reviews', async () => {
        mockReviews();

        const response = await request(createApp())
            .get('/api/reviews/2?rating=1');

        expect(response.status).toBe(200);
        expect(response.body.reviews).toHaveLength(0);
        expect(response.body.message)
            .toBe('No reviews match the selected rating.');
    });

    test('Preserves overall average and review count', async () => {
        mockReviews();

        const response = await request(createApp())
            .get('/api/reviews/2?rating=5');

        expect(response.status).toBe(200);
        expect(response.body.averageRating).toBe(4);
        expect(response.body.totalReviews).toBe(3);
        expect(response.body.reviews).toHaveLength(1);
    });
});

describe('NEW-04 Search Filters', () => {

    test('Searches users by skill and major', async () => {
        db.execute.mockResolvedValueOnce([[
            {
                id: 2,
                name: 'Alex',
                major: 'Computer Science'
            }
        ]]);

        const response = await request(createApp())
            .get('/api/search?skill=Python&major=Computer%20Science');

        expect(response.status).toBe(200);
        expect(response.body.users).toHaveLength(1);

        expect(db.execute).toHaveBeenCalledWith(
            expect.stringContaining(
                'AND LOWER(TRIM(u.major)) = ?'
            ),
            ['%python%', 1, 'computer science']
        );
    });

    test('Supports original search without major', async () => {
        db.execute.mockResolvedValueOnce([[
            {
                id: 2,
                name: 'Alex',
                major: 'Computer Science'
            }
        ]]);

        const response = await request(createApp())
            .get('/api/search?skill=Python');

        expect(response.status).toBe(200);
        expect(response.body.users).toHaveLength(1);

        expect(db.execute).toHaveBeenCalledWith(
            expect.not.stringContaining(
                'AND LOWER(TRIM(u.major)) = ?'
            ),
            ['%python%', 1]
        );
    });

    test('Rejects invalid major filter', async () => {
        const response = await request(createApp())
            .get('/api/search?skill=Python&major=');

        expect(response.status).toBe(400);
        expect(db.execute).not.toHaveBeenCalled();
    });

    test('Handles no matching users', async () => {
        db.execute.mockResolvedValueOnce([[]]);

        const response = await request(createApp())
            .get('/api/search?skill=Python&major=Biology');

        expect(response.status).toBe(200);
        expect(response.body.users).toHaveLength(0);
    });
});