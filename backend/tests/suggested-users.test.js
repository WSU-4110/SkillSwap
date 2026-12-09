const express = require('express');
const request = require('supertest');
const db = require('../db');
const matchesRouter = require('../routes/skill-matches');

jest.mock('../db', () => ({
    execute: jest.fn()
}));

function createApp(userId) {
    const app = express();

    app.use((req, res, next) => {
        req.session = userId ? { userId } : {};
        next();
    });

    app.use('/api/matches', matchesRouter);
    return app;
}

beforeEach(() => {
    jest.resetAllMocks();
});

describe('FR-08 Suggested Users API', () => {

    test('Rejects unauthenticated users', async () => {
        const response = await request(createApp())
            .get('/api/matches');

        expect(response.status).toBe(401);
    });

    test('Returns suggested users and matching skills', async () => {
        db.execute
            .mockResolvedValueOnce([[{ id: 1 }]])
            .mockResolvedValueOnce([[
                {
                    id: 2,
                    name: 'Student A',
                    major: 'Computer Science',
                    matchingSkill: 'Java'
                }
            ]]);

        const response = await request(createApp(1))
            .get('/api/matches');

        expect(response.status).toBe(200);
        expect(response.body.users[0]).toEqual({
            id: 2,
            name: 'Student A',
            major: 'Computer Science',
            matchingSkills: ['Java']
        });
    });

    test('Groups multiple skills for the same user', async () => {
        db.execute
            .mockResolvedValueOnce([[{ id: 1 }]])
            .mockResolvedValueOnce([[
                {
                    id: 2,
                    name: 'Student A',
                    matchingSkill: 'Java'
                },
                {
                    id: 2,
                    name: 'Student A',
                    matchingSkill: 'Python'
                }
            ]]);

        const response = await request(createApp(1))
            .get('/api/matches');

        expect(response.body.users).toHaveLength(1);
        expect(response.body.users[0].matchingSkills)
            .toEqual(['Java', 'Python']);
    });

    test('Handles users without learning skills', async () => {
        db.execute.mockResolvedValueOnce([[]]);

        const response = await request(createApp(1))
            .get('/api/matches');

        expect(response.status).toBe(200);
        expect(response.body.users).toEqual([]);
        expect(response.body.message)
            .toBe('Add a skill you want to learn to find matches.');
    });

    test('Handles no available suggestions', async () => {
        db.execute
            .mockResolvedValueOnce([[{ id: 1 }]])
            .mockResolvedValueOnce([[]]);

        const response = await request(createApp(1))
            .get('/api/matches');

        expect(response.status).toBe(200);
        expect(response.body.users).toEqual([]);
        expect(response.body.message)
            .toBe('No matching users are available yet.');
    });

    test('Checks that the query excludes the current user', async () => {
        db.execute
            .mockResolvedValueOnce([[{ id: 1 }]])
            .mockResolvedValueOnce([[]]);

        await request(createApp(1))
            .get('/api/matches');

        expect(db.execute).toHaveBeenNthCalledWith(
            2,
            expect.stringContaining('u.id <> ?'),
            [1, 1]
        );
    });

    test('Handles database errors', async () => {
        db.execute.mockRejectedValueOnce(
            new Error('Database error')
        );

        const consoleSpy = jest
            .spyOn(console, 'error')
            .mockImplementation(() => {});

        try {
            const response = await request(createApp(1))
                .get('/api/matches');

            expect(response.status).toBe(500);
        } finally {
            consoleSpy.mockRestore();
        }
    });
});