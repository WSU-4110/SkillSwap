
"use strict";

// FR15 - Ratings, Reviews, Filtering and Sorting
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

    // Filtering and sorting controls.
    const controls = document.getElementById("reviews-controls");
    const ratingFilter = document.getElementById("reviews-rating-filter");
    const sortSelect = document.getElementById("reviews-sort");
    const matchCount = document.getElementById("reviews-match-count");
    const resetButton = document.getElementById("reviews-reset");

    let allReviews = [];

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

    // Compare review dates and use review IDs to break ties.
    // Reviews with invalid dates appear last in either sort order.
    function compareReviews(first, second) {
        const firstDate = first.created_at
            ? new Date(first.created_at).getTime()
            : NaN;

        const secondDate = second.created_at
            ? new Date(second.created_at).getTime()
            : NaN;

        const oldestFirst = sortSelect.value === "oldest";

        if (Number.isNaN(firstDate) && !Number.isNaN(secondDate)) {
            return 1;
        }

        if (!Number.isNaN(firstDate) && Number.isNaN(secondDate)) {
            return -1;
        }

        if (!Number.isNaN(firstDate) &&
            !Number.isNaN(secondDate) &&
            firstDate !== secondDate) {
            return oldestFirst
                ? firstDate - secondDate
                : secondDate - firstDate;
        }

        return oldestFirst
            ? Number(first.id) - Number(second.id)
            : Number(second.id) - Number(first.id);
    }

    // Apply filters without modifying the original review collection.
    function renderFilteredReviews() {
        const selectedRating = ratingFilter.value;

        const filteredReviews = allReviews.filter(review =>
            selectedRating === "all" ||
            Number(review.rating) === Number(selectedRating)
        );

        filteredReviews.sort(compareReviews);

        reviewList.replaceChildren();

        const reviewLabel = allReviews.length === 1
            ? "review"
            : "reviews";

        matchCount.textContent =
            `Showing ${filteredReviews.length} of ${allReviews.length} ${reviewLabel}`;

        if (filteredReviews.length === 0) {
            const emptyMessage = createElement(
                "p",
                "review-no-matches",
                "No reviews match your selected rating."
            );

            reviewList.appendChild(emptyMessage);
            return;
        }

        filteredReviews.forEach(function (review) {
            reviewList.appendChild(createReview(review));
        });
    }

    // Restore the default filter and sort settings.
    function resetFilters() {
        ratingFilter.value = "all";
        sortSelect.value = "newest";
        renderFilteredReviews();
    }

    // Retrieve and display reviews from the FR15 API.
    async function loadReviews() {
        summary.hidden = true;
        controls.hidden = true;
        retryButton.hidden = true;

        allReviews = [];
        matchCount.textContent = "";
        ratingFilter.value = "all";
        sortSelect.value = "newest";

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
                if (!window.SkillSwapSession?.isRedirecting?.()) { window.location.href = "login.html"; }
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

            allReviews = data.reviews.slice();

            average.textContent = data.averageRating.toFixed(1);
            displayStars(averageStars, data.averageRating);

            total.textContent = data.totalReviews === 1
                ? "1 review"
                : `${data.totalReviews} reviews`;

            // Overall ratings remain unchanged when filtering.
            renderDistribution(allReviews);
            renderFilteredReviews();

            summary.hidden = false;
            controls.hidden = false;
            status.hidden = true;

        } catch (error) {
            summary.hidden = true;
            controls.hidden = true;
            allReviews = [];
            matchCount.textContent = "";
            reviewList.replaceChildren();

            status.textContent =
                "Unable to load reviews. Please try again.";
            status.className = "error";
            retryButton.hidden = false;
        }
    }

    // Register filtering and sorting events.
    ratingFilter.addEventListener("change", renderFilteredReviews);
    sortSelect.addEventListener("change", renderFilteredReviews);
    resetButton.addEventListener("click", resetFilters);
    retryButton.addEventListener("click", loadReviews);

    loadReviews();
})();
