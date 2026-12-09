
"use strict";

// Student Ranking Page
(function () {
    const api = "http://localhost:3000/api";
    const status = document.getElementById("ranking-status");
    const rankingList = document.getElementById("ranking-list");
    const rankingCount = document.getElementById("ranking-count");
    const retryButton = document.getElementById("ranking-retry");

    // Safely create elements without interpreting user data as HTML.
    function createElement(tag, className, text) {
        const element = document.createElement(tag);
        element.className = className;

        if (text !== undefined) {
            element.textContent = text;
        }

        return element;
    }

    // Validate ranking information returned by the backend.
    function isValidRanking(student) {
        return student &&
            Number.isSafeInteger(student.id) &&
            student.id > 0 &&
            Number.isInteger(student.rank) &&
            student.rank > 0 &&
            typeof student.name === "string" &&
            typeof student.averageRating === "number" &&
            Number.isFinite(student.averageRating) &&
            student.averageRating >= 1 &&
            student.averageRating <= 5 &&
            Number.isInteger(student.totalReviews) &&
            student.totalReviews > 0;
    }

    // Create a ranking card for an individual student.
    function createRankingCard(student) {
        const card = createElement("article", "ranking-card");

        const position = createElement(
            "div",
            "ranking-position",
            `#${student.rank}`
        );

        position.setAttribute(
            "aria-label",
            `Rank ${student.rank}`
        );

        if (student.rank === 1) {
            position.classList.add("rank-first");
        } else if (student.rank === 2) {
            position.classList.add("rank-second");
        } else if (student.rank === 3) {
            position.classList.add("rank-third");
        }

        const name = student.name.trim() || "SkillSwap Student";

        const avatar = createElement(
            "div",
            "ranking-avatar",
            name.charAt(0).toUpperCase()
        );

        avatar.setAttribute("aria-hidden", "true");

        const studentInfo = createElement(
            "div",
            "ranking-student-info"
        );

        const studentName = createElement(
            "h3",
            "ranking-student-name",
            name
        );

        const major = createElement(
            "p",
            "ranking-student-major",
            student.major || "Major not specified"
        );

        studentInfo.append(studentName, major);

        const rating = createElement("div", "ranking-rating");

        const roundedRating = Math.round(student.averageRating);

        const stars = createElement(
            "div",
            "ranking-stars",
            "\u2605".repeat(roundedRating) +
            "\u2606".repeat(5 - roundedRating)
        );

        stars.setAttribute("aria-hidden", "true");

        const average = createElement(
            "p",
            "ranking-average",
            student.averageRating.toFixed(2)
        );

        average.setAttribute(
            "aria-label",
            `${student.averageRating} out of 5 stars`
        );

        const reviewCount = createElement(
            "p",
            "ranking-review-count",
            student.totalReviews === 1
                ? "1 review"
                : `${student.totalReviews} reviews`
        );

        rating.append(stars, average, reviewCount);

        const profileLink = createElement(
            "a",
            "ranking-profile-link",
            "View Profile"
        );

        profileLink.href =
            `user-profile.html?id=${student.id}`;

        profileLink.setAttribute(
            "aria-label",
            `View ${name}'s profile`
        );

        card.append(
            position,
            avatar,
            studentInfo,
            rating,
            profileLink
        );

        return card;
    }

    // Retrieve rankings from the backend.
    async function loadRankings() {
        rankingList.replaceChildren();
        rankingCount.hidden = true;
        retryButton.hidden = true;

        status.hidden = false;
        status.className = "";
        status.textContent = "Loading student rankings...";

        try {
            const response = await fetch(`${api}/rankings`, {
                credentials: "include",
                cache: "no-store"
            });

            if (response.status === 401) {
                if (!window.SkillSwapSession?.isRedirecting?.()) { window.location.replace("login.html"); }
                return;
            }

            if (!response.ok) {
                throw new Error("Unable to retrieve rankings.");
            }

            const data = await response.json();

            if (!Array.isArray(data.rankings) ||
                !data.rankings.every(isValidRanking)) {
                throw new Error("Invalid ranking response.");
            }

            if (data.rankings.length === 0) {
                status.textContent =
                    "No ranked students yet. Rankings will appear once students receive reviews.";
                return;
            }

            // Preserve the ranking order calculated by the backend.
            data.rankings.forEach(student => {
                rankingList.appendChild(
                    createRankingCard(student)
                );
            });

            rankingCount.textContent =
                data.rankings.length === 1
                    ? "1 student"
                    : `${data.rankings.length} students`;

            rankingCount.hidden = false;
            status.hidden = true;

        } catch (error) {
            rankingList.replaceChildren();
            rankingCount.hidden = true;

            status.textContent =
                "Unable to load student rankings. Please try again.";

            status.className = "error";
            status.hidden = false;
            retryButton.hidden = false;
        }
    }

    retryButton.addEventListener("click", loadRankings);

    loadRankings();
})();
