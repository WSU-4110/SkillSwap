// Maximum signed MySQL INT value
const MAX_MEETING_ID = 2147483647;

function isValidMeetingId(meetingId) {
    return Number.isInteger(meetingId) &&
        meetingId > 0 &&
        meetingId <= MAX_MEETING_ID;
}

function isValidRating(rating) {
    return Number.isInteger(rating) &&
        rating >= 1 &&
        rating <= 5;
}

function isValidComment(comment) {
    return typeof comment === 'string' &&
        comment.trim().length > 0 &&
        comment.length <= 1000;
}

module.exports = {
    isValidMeetingId,
    isValidRating,
    isValidComment
};