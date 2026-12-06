
"use strict";

// FR15 - Ratings and Reviews Display
(function () {
    const api = "http://localhost:3000/api";
    const userId = Number(new URLSearchParams(window.location.search).get("id"));
    const status = document.getElementById("reviews-status");
    const summary = document.getElementById("reviews-summary");
    const average = document.getElementById("reviews-average");
    const averageStars = document.getElementById("reviews-average-stars");
    const total = document.getElementById("reviews-total");
    const distribution = document.getElementById("reviews-distribution");
    const reviewList = document.getElementById("reviews-list");
    const retryButton = document.getElementById("reviews-retry");

    // Create elements without interpreting user content as HTML.
    function createElement(tag, className, text) {
        const element = document.createElement(tag);
        element.className = className;
        if (text !== undefined) {
            element.textContent = text;
        }
        return element;
    }

    function displayStars(element, rating) {
        const rounded = Math.max(0, Math.min(5, Math.round(rating)));
        element.textContent = "\u2605".repeat(rounded) +
            "\u2606".repeat(5 - rounded);
        element.setAttribute("role", "img");
        element.setAttribute("aria-label", `${rating} out of 5 stars`);
    }

    // Display the number of reviews for each star rating.
    function renderDistribution(reviews) {
        distribution.replaceChildren();

        for (let rating = 5; rating >= 1; rating--) {
            const count = reviews.filter(
                review => Number(review.rating) === rating
            ).length;

            const percentage = reviews.length
                ? (count / reviews.length) * 100
                : 0;

            const row = createElement("div", "review-distribution-row");
            const label = createElement(
                "span", "review-distribution-label", rating
            );
            const track = createElement("div", "review-distribution-track");
            const fill = createElement("div", "review-distribution-fill");
            const countLabel = createElement(
                "span", "review-distribution-count", count
            );

            fill.style.width = `${percentage}%`;
            track.setAttribute("aria-hidden", "true");
            track.appendChild(fill);
            row.setAttribute(
                "aria-label", `${rating} stars: ${count} reviews`
            );
            row.append(label, track, countLabel);
            distribution.appendChild(row);
        }
    }

    // Create an individual review.
    function createReview(review) {
        const name = String(review.reviewer_name || "SkillSwap Student");
        const rating = Number(review.rating);
        const item = createElement("article", "review-item");

        const avatar = createElement(
            "div", "review-avatar", name.charAt(0).toUpperCase()
        );
        avatar.setAttribute("aria-hidden", "true");

        const content = createElement("div", "review-item-content");
        const author = createElement("h3", "review-author", name);
        const meta = createElement("div", "review-meta");
        const stars = createElement("span", "review-stars");

        displayStars(stars, rating);

        const date = new Date(review.created_at);
        const formattedDate = Number.isNaN(date.getTime())
            ? "Date unavailable"
            : date.toLocaleDateString("en-US", {
                year: "numeric",
                month: "long",
                day: "numeric"
            });

        const dateLabel = createElement(
            "span", "review-date", formattedDate
        );
        const comment = createElement(
            "p", "review-text", review.comment || ""
        );

        meta.append(stars, dateLabel);
        content.append(author, meta, comment);
        item.append(avatar, content);

        return item;
    }

    // Retrieve and display reviews from the FR15 API.
    async function loadReviews() {
        summary.hidden = true;
        retryButton.hidden = true;
        reviewList.replaceChildren();
        status.hidden = false;
        status.className = "";
        status.textContent = "Loading reviews...";

        if (!Number.isInteger(userId) ||
            userId <= 0 || userId > 2147483647) {
            status.textContent = "Invalid student profile.";
            status.className = "error";
            return;
        }

        try {
            const response = await fetch(`${api}/reviews/${userId}`, {
                credentials: "include",
                cache: "no-store"
            });

            if (response.status === 401) {
                window.location.href = "login.html";
                return;
            }

            if (!response.ok) {
                throw new Error("Unable to load reviews.");
            }

            const data = await response.json();

            if (!Array.isArray(data.reviews) ||
                !Number.isInteger(data.totalReviews) ||
                data.totalReviews !== data.reviews.length) {
                throw new Error("Invalid review response.");
            }

            if (data.totalReviews === 0) {
                status.textContent = "No reviews yet.";
                return;
            }

            if (typeof data.averageRating !== "number" ||
                !Number.isFinite(data.averageRating) ||
                data.averageRating < 1 || data.averageRating > 5 ||
                data.reviews.some(review =>
                    !Number.isInteger(Number(review.rating)) ||
                    Number(review.rating) < 1 ||
                    Number(review.rating) > 5
                )) {
                throw new Error("Invalid rating information.");
            }

            average.textContent = data.averageRating.toFixed(1);
            displayStars(averageStars, data.averageRating);

            total.textContent = data.totalReviews === 1
                ? "1 review"
                : `${data.totalReviews} reviews`;

            renderDistribution(data.reviews);

            data.reviews.forEach(function (review) {
                reviewList.appendChild(createReview(review));
            });

            summary.hidden = false;
            status.hidden = true;

        } catch (error) {
            summary.hidden = true;
            reviewList.replaceChildren();
            status.textContent =
                "Unable to load reviews. Please try again.";
            status.className = "error";
            retryButton.hidden = false;
        }
    }

    retryButton.addEventListener("click", loadReviews);
    loadReviews();
})();
