function isValidMeetingId(meetingId) {
    return Number.isInteger(meetingId) &&
        meetingId > 0 &&
        meetingId <= 2147483647;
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