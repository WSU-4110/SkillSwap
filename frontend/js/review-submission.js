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

    ratingDescription.textContent = rating
        ? `${rating} out of 5 stars`
        : "No rating selected";
}

starButtons.forEach(function (button) {
    button.addEventListener("click", function () {
        updateRating(Number(button.dataset.rating));
    });
});

// Update the review character counter.
reviewComment.addEventListener("input", function () {
    characterCount.textContent =
        `${reviewComment.value.length} / 1000`;
});

// Display submission feedback.
function showReviewStatus(message, type) {
    reviewStatus.textContent = message;
    reviewStatus.className = type;
}

// Retrieve completed meetings involving the displayed student.
async function loadReviewMeetings() {
    reviewForm.hidden = true;

    if (!Number.isInteger(profileUserId) || profileUserId <= 0) {
        availability.textContent = "Invalid student profile.";
        return;
    }

    try {
        const response = await fetch(`${reviewApi}/meetings`, {
            credentials: "include",
            cache: "no-store"
        });

        if (response.status === 401) {
            window.location.href = "login.html";
            return;
        }

        if (!response.ok) {
            throw new Error("Could not load completed meetings.");
        }

        const data = await response.json();

        if (!Array.isArray(data.meetings)) {
            throw new Error("Invalid meeting response.");
        }

        const completedMeetings = data.meetings.filter(function (meeting) {
            return meeting.status === "completed" &&
                (Number(meeting.senderId) === profileUserId ||
                 Number(meeting.recipientId) === profileUserId);
        });

        if (completedMeetings.length === 0) {
            availability.textContent =
                "You can leave a review after completing a meeting with this student.";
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

    } catch (error) {
        availability.textContent =
            "Unable to load completed meetings. Please refresh and try again.";
    }
}

// Validate and submit the review.
reviewForm.addEventListener("submit", async function (event) {
    event.preventDefault();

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

    if (!comment || reviewComment.value.length > 1000) {
        showReviewStatus(
            "Please enter a review between 1 and 1000 characters.",
            "error"
        );
        return;
    }

    submitButton.disabled = true;
    showReviewStatus("Submitting your review...", "");

    try {
        const response = await fetch(`${reviewApi}/reviews`, {
            method: "POST",
            credentials: "include",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                meetingId: meetingId,
                rating: selectedRating,
                comment: comment
            })
        });

        if (response.status === 401) {
            window.location.href = "login.html";
            return;
        }

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Could not submit review.");
        }

        meetingSelect.selectedOptions[0].remove();

        reviewForm.reset();
        updateRating(0);
        characterCount.textContent = "0 / 1000";

        showReviewStatus("Review submitted successfully!", "success");

        if (meetingSelect.options.length === 1) {
            submitButton.disabled = true;
            availability.textContent =
                "No additional completed meetings available for review.";
        }

    } catch (error) {
        showReviewStatus(error.message, "error");

    } finally {
        submitButton.disabled = meetingSelect.options.length === 1;
    }
});

loadReviewMeetings();