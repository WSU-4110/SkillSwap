const {
    isValidMeetingId,
    isValidRating,
    isValidComment
} = require('../utils/review-validation');

describe('FR14 Review Validation Tests', () => {

    test('Accepts valid meeting ID', () => {
        expect(isValidMeetingId(1)).toBe(true);
    });
    test('Accepts maximum meeting ID', () => {
    expect(isValidMeetingId(2147483647)).toBe(true);
});

test('Rejects meeting ID above maximum', () => {
    expect(isValidMeetingId(2147483648)).toBe(false);
});

    test('Rejects invalid meeting IDs', () => {
        expect(isValidMeetingId(-1)).toBe(false);
        expect(isValidMeetingId(0)).toBe(false);
        expect(isValidMeetingId('1')).toBe(false);
        expect(isValidMeetingId(1.5)).toBe(false);
    });

    test('Accepts ratings from 1 to 5', () => {
        for (let rating = 1; rating <= 5; rating++) {
            expect(isValidRating(rating)).toBe(true);
        }
    });

    test('Rejects invalid ratings', () => {
        expect(isValidRating(0)).toBe(false);
        expect(isValidRating(6)).toBe(false);
        expect(isValidRating(2.5)).toBe(false);
        expect(isValidRating('5')).toBe(false);
    });

    test('Accepts a valid review comment', () => {
        expect(isValidComment('Great experience!')).toBe(true);
    });

    test('Rejects empty review comments', () => {
        expect(isValidComment('')).toBe(false);
        expect(isValidComment('   ')).toBe(false);
    });

    test('Checks review character limit', () => {
        expect(isValidComment('A'.repeat(1000))).toBe(true);
        expect(isValidComment('A'.repeat(1001))).toBe(false);
    });

    test('Rejects non-string comments', () => {
        expect(isValidComment(123)).toBe(false);
        expect(isValidComment(null)).toBe(false);
    });

});