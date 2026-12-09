
"use strict";
// FR14 - Rating and Review Submission
const reviewApi = "http://localhost:3000/api";
const reviewForm = document.getElementById("review-form");
const meetingSelect = document.getElementById("review-meeting");
const reviewComment = document.getElementById("review-comment");
const reviewStatus = document.getElementById("review-status");
const availability = document.getElementById("review-availability");
const submitButton = document.getElementById("submit-review-button");
const characterCount = document.getElementById("review-character-count");
const ratingDescription = document.getElementById("rating-description");
const starButtons = document.querySelectorAll("#star-rating button");

let selectedRating = 0;
let submitting = false;

const profileUserId = Number(
    new URLSearchParams(window.location.search).get("id")
);

// Display the selected star rating.
function updateRating(rating) {
    selectedRating = rating;

    starButtons.forEach(function (button) {
        const value = Number(button.dataset.rating);
        button.classList.toggle("selected", value <= rating);
        button.setAttribute("aria-pressed", String(value === rating));
    });

    const descriptions = [
        "Tap a star to rate",
        "Poor",
        "Fair",
        "Good",
        "Very good",
        "Excellent"
    ];

    ratingDescription.textContent = descriptions[rating];
}

starButtons.forEach(function (button) {
    button.addEventListener("click", function () {
        updateRating(Number(button.dataset.rating));
    });
});

// Update the character counter.
function updateCharacterCount() {
    characterCount.textContent =
        `${reviewComment.value.length} / ${reviewComment.maxLength}`;
}

reviewComment.addEventListener("input", updateCharacterCount);

function showReviewStatus(message, type) {
    reviewStatus.textContent = message;
    reviewStatus.className = type;
}

// Prevent changes while submitting.
function setSubmitting(value) {
    submitting = value;
    meetingSelect.disabled = value;
    reviewComment.disabled = value;
    starButtons.forEach(button => button.disabled = value);
    submitButton.disabled = value || meetingSelect.options.length === 1;
}

// Retrieve completed, unreviewed meetings with the displayed student.
async function loadReviewMeetings() {
    reviewForm.hidden = true;

    if (!Number.isInteger(profileUserId) || profileUserId <= 0) {
        availability.textContent = "Invalid student profile.";
        return;
    }

    try {
        const options = {
            credentials: "include",
            cache: "no-store"
        };

        const profileResponse = await fetch(`${reviewApi}/profile`, options);

        if (profileResponse.status === 401) {
            if (!window.SkillSwapSession?.isRedirecting?.()) { window.location.href = "login.html"; }
            return;
        }

        if (!profileResponse.ok) {
            throw new Error("Could not verify your profile.");
        }

        const profileData = await profileResponse.json();

        if (!profileData || !profileData.profile) {
            throw new Error("Invalid profile response.");
        }

        const currentUserId = Number(profileData.profile.id);

        if (!Number.isInteger(currentUserId) || currentUserId <= 0) {
            throw new Error("Invalid signed-in user.");
        }

        if (currentUserId === profileUserId) {
            availability.textContent = "You cannot review your own profile.";
            return;
        }

        const response = await fetch(`${reviewApi}/meetings`, options);

        if (response.status === 401) {
            if (!window.SkillSwapSession?.isRedirecting?.()) { window.location.href = "login.html"; }
            return;
        }

        if (!response.ok) {
            throw new Error("Could not load completed meetings.");
        }

        const data = await response.json();

        if (!data || !Array.isArray(data.meetings)) {
            throw new Error("Invalid meeting response.");
        }

        // Retrieve meetings already reviewed by the signed-in user.
        const reviewedResponse = await fetch(
            `${reviewApi}/reviews/reviewed-meetings`, options
        );

        if (reviewedResponse.status === 401) {
            if (!window.SkillSwapSession?.isRedirecting?.()) { window.location.href = "login.html"; }
            return;
        }

        if (!reviewedResponse.ok) {
            throw new Error("Could not load previously reviewed meetings.");
        }

        const reviewedData = await reviewedResponse.json();

        if (!reviewedData || !Array.isArray(reviewedData.meetingIds)) {
            throw new Error("Invalid reviewed meetings response.");
        }

        const reviewedMeetingIds = new Set(
            reviewedData.meetingIds.map(Number)
        );

        // Include only completed meetings that have not been reviewed.
        const completedMeetings = data.meetings.filter(function (meeting) {
            const sender = Number(meeting.senderId);
            const recipient = Number(meeting.recipientId);

            return meeting.status === "completed" &&
                !reviewedMeetingIds.has(Number(meeting.id)) &&
                ((sender === currentUserId && recipient === profileUserId) ||
                 (recipient === currentUserId && sender === profileUserId));
        });

        if (completedMeetings.length === 0) {
            availability.textContent =
                "No completed, unreviewed meetings are available with this student.";
            return;
        }

        completedMeetings.forEach(function (meeting) {
            const option = document.createElement("option");
            option.value = String(meeting.id);

            const date = new Date(meeting.startsAt);

            option.textContent = Number.isNaN(date.getTime())
                ? `Meeting #${meeting.id}`
                : `Meeting #${meeting.id} - ${date.toLocaleString()}`;

            meetingSelect.appendChild(option);
        });

        availability.textContent = "";
        reviewForm.hidden = false;
        updateRating(0);

    } catch (error) {
        availability.textContent =
            "Unable to load completed meetings. Please refresh and try again.";
    }
}

// Remove a meeting that has already been reviewed.
function removeReviewedMeeting(meetingId) {
    const option = Array.from(meetingSelect.options)
        .find(item => item.value === String(meetingId));

    if (option) option.remove();

    if (meetingSelect.options.length === 1) {
        availability.textContent =
            "No additional completed meetings available for review.";
    }
}

// Validate and submit the review.
reviewForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    if (submitting) return;

    const meetingId = Number(meetingSelect.value);
    const comment = reviewComment.value.trim();

    if (!Number.isInteger(meetingId) ||
        meetingId <= 0 || meetingId > 2147483647) {
        showReviewStatus("Please select a completed meeting.", "error");
        return;
    }

    if (!Number.isInteger(selectedRating) ||
        selectedRating < 1 || selectedRating > 5) {
        showReviewStatus("Please select a rating from 1 to 5.", "error");
        return;
    }

    if (!comment || reviewComment.value.length > reviewComment.maxLength) {
        showReviewStatus(
            `Please enter a review between 1 and ${reviewComment.maxLength} characters.`,
            "error"
        );
        return;
    }

    setSubmitting(true);
    showReviewStatus("Submitting your review...", "");

    try {
        const response = await fetch(`${reviewApi}/reviews`, {
            method: "POST",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                meetingId,
                rating: selectedRating,
                comment
            })
        });

        if (response.status === 401) {
            if (!window.SkillSwapSession?.isRedirecting?.()) { window.location.href = "login.html"; }
            return;
        }

        let data;

        try {
            data = await response.json();

            if (!data || typeof data !== "object" || Array.isArray(data)) {
                throw new Error("Invalid response.");
            }
        } catch (error) {
            showReviewStatus(
                "The server returned an invalid response. Please try again.",
                "error"
            );
            return;
        }

        if (response.status === 409) {
            removeReviewedMeeting(meetingId);
            showReviewStatus(
                data.message || "You already reviewed this meeting.",
                "error"
            );
            return;
        }

        if (!response.ok) {
            throw new Error(data.message || "Could not submit review.");
        }

        removeReviewedMeeting(meetingId);
        reviewForm.reset();
        updateRating(0);
        updateCharacterCount();

        showReviewStatus("Review submitted successfully!", "success");

    } catch (error) {
        showReviewStatus(error.message, "error");
    } finally {
        setSubmitting(false);
    }
});

updateCharacterCount();
loadReviewMeetings();
