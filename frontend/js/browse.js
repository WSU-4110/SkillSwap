
"use strict";

const API_URL = "http://localhost:3000";

// =========================
// NFR-5: ERROR HANDLING
// =========================

function showBrowseError(status, message) {
    status.replaceChildren();
    status.textContent = message;
    status.setAttribute("role", "alert");
    status.style.color = "#991b1b";
}

function showBrowseStatus(status, message) {
    status.replaceChildren();
    status.textContent = message;
    status.setAttribute("role", "status");
    status.style.color = "";
}

function getBrowseErrorMessage(error, action) {
    if (error instanceof TypeError) {
        return (
            "Unable to connect to SkillSwap. " +
            "Please check your connection and try again."
        );
    }

    return "Could not " + action + ". Please try again later.";
}

// =========================
// CREATE STUDENT CARD
// =========================

function createStudentCard(user) {
    const card = document.createElement("article");
    card.className = "student-card";

    const name = String(user.name || "").trim() || "Unknown student";

    const header = document.createElement("div");
    header.className = "student-card-header";

    const avatar = document.createElement("div");
    avatar.className = "student-avatar";
    avatar.setAttribute("aria-hidden", "true");
    avatar.textContent = name.split(/\s+/)
        .slice(0, 2)
        .map(word => word.charAt(0).toUpperCase())
        .join("");

    const info = document.createElement("div");
    info.className = "student-info";

    const heading = document.createElement("h3");
    heading.textContent = name;

    const major = document.createElement("p");
    major.className = "student-major";
    major.textContent = user.major || "Major not provided";

    info.append(heading, major);
    header.append(avatar, info);
    card.appendChild(header);

    if (Array.isArray(user.matchingSkills) &&
        user.matchingSkills.length) {

        const skillsSection = document.createElement("div");
        skillsSection.className = "student-skills";

        const label = document.createElement("p");
        label.className = "student-skills-label";
        label.textContent = "Matching Skills";

        const tags = document.createElement("div");
        tags.className = "student-skill-tags";

        user.matchingSkills.forEach(skill => {
            const tag = document.createElement("span");
            tag.className = "student-skill-tag";
            tag.textContent = skill;
            tags.appendChild(tag);
        });

        skillsSection.append(label, tags);
        card.appendChild(skillsSection);
    }

    const link = document.createElement("a");
    link.className = "student-profile-button";
    link.href = "user-profile.html?id=" +
        encodeURIComponent(user.id);
    link.textContent = "View Profile \u2192";
    link.setAttribute("aria-label", "View profile of " + name);

    card.appendChild(link);

    return card;
}

// =========================
// SPRINT 3: SUGGESTED STUDENT CARD
// =========================

function getUniqueMatchingSkills(skills) {
    return Array.isArray(skills)
        ? [...new Set(skills)]
        : [];
}

function createSuggestedStudentCard(user) {
    const card = document.createElement("article");
    card.className = "suggested-student-card";

    const heading = document.createElement("h3");
    heading.textContent = user.name || "Unknown student";

    const major = document.createElement("p");
    major.className = "suggested-student-major";
    major.textContent = user.major || "Major not provided";

    const matchingSkills = getUniqueMatchingSkills(user.matchingSkills);
    const matchCount = document.createElement("span");
    matchCount.className = "match-count";
    matchCount.textContent =
        matchingSkills.length +
        (matchingSkills.length === 1
            ? " matching skill"
            : " matching skills");

    const skillTags = document.createElement("div");
    skillTags.className = "matching-skill-tags";

    matchingSkills.forEach(function (skill) {
        const tag = document.createElement("span");
        tag.className = "matching-skill-tag";
        tag.textContent = skill;
        skillTags.appendChild(tag);
    });

    const rating = document.createElement("p");
    rating.className = "suggested-student-rating";

    const averageRating = Number(user.averageRating);
    const reviewCount = Number(user.totalReviews);

    const totalReviews =
        Number.isSafeInteger(reviewCount) && reviewCount >= 0
            ? reviewCount
            : 0;

    const validRating =
        user.averageRating != null &&
        Number.isFinite(averageRating) &&
        averageRating >= 0 &&
        averageRating <= 5;

    if (totalReviews > 0 && validRating) {
        const star = document.createElement("span");
        star.className = "suggested-rating-star";
        star.textContent = "★ ";

        rating.appendChild(star);

        rating.append(
            averageRating.toFixed(1) +
            " / 5 (" + totalReviews +
            (totalReviews === 1 ? " review)" : " reviews)")
        );
    } else {
        rating.textContent =
            user.rankingUnavailable ||
                (totalReviews > 0 && !validRating)
                ? "Rating unavailable"
                : "Not rated yet";
    }

    const studentId = Number(user.id);

    const validId =
        Number.isSafeInteger(studentId) &&
        studentId > 0;

    const link = document.createElement(
        validId ? "a" : "span"
    );

    link.className = "suggested-profile-link";

    if (validId) {
        link.href =
            "user-profile.html?id=" +
            encodeURIComponent(studentId);

        link.textContent =
            "View Profile: " + (user.name || "Unknown student");
    } else {
        link.textContent = "Profile unavailable";
    }

    card.append(
        heading,
        major,
        matchCount,
        skillTags,
        rating,
        link
    );

    return card;
}


// =========================
// NFR-5: EMPTY STATES
// =========================

function showEmptyState(container, title, description) {
    container.replaceChildren();

    const emptyBox = document.createElement("div");
    emptyBox.className = "skills-box";
    emptyBox.style.textAlign = "center";
    emptyBox.style.padding = "30px 20px";
    emptyBox.style.marginTop = "15px";
    emptyBox.style.border = "1px solid #bfdbfe";
    emptyBox.style.borderRadius = "12px";
    emptyBox.style.backgroundColor = "#eff6ff";

    const icon = document.createElement("div");
    icon.textContent = "🔎";
    icon.style.fontSize = "32px";
    icon.style.marginBottom = "10px";

    const heading = document.createElement("h3");
    heading.textContent = title;
    heading.style.color = "#1e40af";
    heading.style.marginBottom = "8px";

    const paragraph = document.createElement("p");
    paragraph.textContent = description;
    paragraph.style.color = "#475569";
    paragraph.style.margin = "0";

    emptyBox.append(icon, heading, paragraph);
    container.appendChild(emptyBox);
}

// =========================
// NFR-5: RETRY BUTTON
// =========================

function showRetryButton(status, message, retryAction) {
    status.replaceChildren();
    status.setAttribute("role", "alert");
    status.style.color = "";

    const text = document.createElement("p");
    text.textContent = message;
    text.style.color = "#b91c1c";
    text.style.marginBottom = "10px";

    const button = document.createElement("button");
    button.type = "button";
    button.textContent = "🔄 Try Again";
    button.classList.add("retry-button");
    button.className = "swap-request-button";

    button.style.backgroundColor = "#006B3F";
    button.style.color = "#FFCC33";
    button.style.border = "none";
    button.style.borderRadius = "8px";
    button.style.padding = "10px 18px";
    button.style.cursor = "pointer";

    button.addEventListener("click", function () {
        button.disabled = true;
        button.textContent = "Retrying...";
        retryAction();
    });

    status.append(text, button);
}

// =========================
// SPRINT 3: RANKED SUGGESTIONS
// =========================

async function rankSuggestedUsers(users) {
    let rankings = new Map();
    let rankingUnavailable = false;

    try {
        const response = await fetch(
            API_URL + "/api/rankings",
            {
                credentials: "include",
                cache: "no-store"
            }
        );

        if (!response.ok) {
            throw new Error("Could not load rankings.");
        }

        const data = await response.json();

        if (!Array.isArray(data.rankings)) {
            throw new Error("Unexpected ranking response.");
        }

        rankings = new Map();

        for (const user of data.rankings) {
            if (!user || typeof user !== "object") continue;

            const id = Number(user.id);
            const rating = Number(user.averageRating);
            const reviews = Number(user.totalReviews);

            if (
                !Number.isSafeInteger(id) ||
                id <= 0 ||
                user.averageRating == null ||
                !Number.isFinite(rating) ||
                rating < 0 ||
                rating > 5 ||
                !Number.isSafeInteger(reviews) ||
                reviews <= 0
            ) {
                continue;
            }

            rankings.set(String(id), {
                averageRating: rating,
                totalReviews: reviews
            });
        }

    } catch (error) {
        console.warn("Rankings unavailable:", error);
        rankingUnavailable = true;
    }

    return users.map(function (user) {
        const ranking = rankings.get(String(user.id));

        return {
            ...user,
            matchingSkills: getUniqueMatchingSkills(user.matchingSkills),
            averageRating: ranking
                ? ranking.averageRating
                : 0,
            totalReviews: ranking
                ? ranking.totalReviews
                : 0,
            rankingUnavailable
        };

    }).sort(function (a, b) {
        return (
            b.matchingSkills.length - a.matchingSkills.length ||
            b.averageRating - a.averageRating ||
            b.totalReviews - a.totalReviews ||
            (a.name || "").localeCompare(b.name || "")
        );
    });
}

// =========================
// LOAD STUDENTS
// =========================

async function loadStudents(endpoint, listId, statusId, emptyMessage) {
    const list = document.getElementById(listId);
    const status = document.getElementById(statusId);

    const loadingId =
        listId === "suggested-users"
            ? "suggestions-loading"
            : "browse-loading";

    const loadingIndicator =
        document.getElementById(loadingId);

    list.replaceChildren();
    showBrowseStatus(status, "");

    if (loadingIndicator) {
        loadingIndicator.hidden = false;
    }

    try {
        const response = await fetch(
            API_URL + endpoint,
            {
                credentials: "include",
                cache: "no-store"
            }
        );

        if (response.status === 401) {
            if (!window.SkillSwapSession?.isRedirecting?.()) { window.location.replace("login.html"); }
            return;
        }

        if (!response.ok) {
            throw new Error(
                "Student request failed: " + response.status
            );
        }

        const data = await response.json();

        if (!Array.isArray(data.users)) {
            throw new Error("Unexpected student response.");
        }

        if (data.users.length === 0) {
            if (listId === "suggested-users") {
                showEmptyState(
                    list,
                    "No matches yet!",
                    "Add more teaching and learning skills " +
                    "to your profile to discover students " +
                    "with similar interests."
                );
            } else {
                showEmptyState(
                    list,
                    "No students available yet",
                    "There are currently no other students " +
                    "to browse. Check back later!"
                );
            }

            showBrowseStatus(status, "");
            return;
        }

        if (listId === "suggested-users") {
            const suggestedUsers = await rankSuggestedUsers(data.users);

            suggestedUsers.forEach(function (user) {
                list.appendChild(createSuggestedStudentCard(user));
            });

            const recommendationMessage =
                suggestedUsers.length +
                (suggestedUsers.length === 1
                    ? " recommended student"
                    : " recommended students");

            const rankingsUnavailable = suggestedUsers.some(
                user => user.rankingUnavailable
            );

            showBrowseStatus(
                status,
                recommendationMessage +
                (rankingsUnavailable
                    ? ". Ratings are temporarily unavailable. Recommendations are based on matching skills."
                    : "")
            );

        } else {
            data.users.forEach(function (user) {
                list.appendChild(createStudentCard(user));
            });

            showBrowseStatus(status, "");
        }

    } catch (error) {
        console.error("Student loading error:", error);

        list.replaceChildren();

        showRetryButton(
            status,
            getBrowseErrorMessage(error, "load students"),
            function () {
                loadStudents(endpoint, listId, statusId, emptyMessage);
            }
        );

    } finally {
        if (loadingIndicator) {
            loadingIndicator.hidden = true;
        }
    }
}

// =========================
// INITIAL STUDENT LOADING
// =========================

loadStudents(
    "/api/matches",
    "suggested-users",
    "suggestions-status",
    "No matching students yet."
);

loadStudents(
    "/api/users",
    "all-users",
    "browse-status",
    "No other students are available yet."
);

// =========================
// FR17: SEARCH STUDENTS
// =========================

const searchForm =
    document.getElementById("search-form");

const skillSearch =
    document.getElementById("skill-search");

const majorFilter =
    document.getElementById("major-filter");

const ratingFilter =
    document.getElementById("rating-filter");

const searchResults =
    document.getElementById("search-results");

const searchStatus =
    document.getElementById("search-status");

const clearSearchButton =
    document.getElementById("clear-search");

// Prevent old searches from replacing newer results.
let searchVersion = 0;

// Load available majors from existing students.
async function loadMajorOptions() {
    try {
        const response = await fetch(
            API_URL + "/api/users",
            {
                credentials: "include",
                cache: "no-store"
            }
        );

        if (response.status === 401) {
            if (!window.SkillSwapSession?.isRedirecting?.()) { window.location.replace("login.html"); }
            return;
        }

        if (!response.ok) {
            throw new Error("Could not load majors.");
        }

        const data = await response.json();

        const majors = [...new Set(
            data.users
                .map(user => (user.major || "").trim())
                .filter(Boolean)
        )].sort((a, b) => a.localeCompare(b));

        majors.forEach(function(major) {
            const option = document.createElement("option");
            option.value = major;
            option.textContent = major;
            majorFilter.appendChild(option);
        });

    } catch (error) {
        console.error("Major loading error:", error);
        majorFilter.options[0].textContent = "Majors unavailable";
        majorFilter.disabled = true;
    }
}

loadMajorOptions();

// =========================
// CLEAR SEARCH BUTTON
// =========================

if (clearSearchButton) {
    clearSearchButton.addEventListener("click", function () {
        searchVersion++;

        skillSearch.value = "";
        majorFilter.value = "";
        ratingFilter.value = "";
        searchResults.replaceChildren();
        showBrowseStatus(searchStatus, "");

        skillSearch.focus();
    });
}

// =========================
// SEARCH API
// =========================

async function searchStudents(skill, major, minRating) {
    const currentSearch = ++searchVersion;

    searchResults.replaceChildren();
    showBrowseStatus(searchStatus, "Searching students...");

    try {
        const endpoint = skill
            ? "/api/users/search?skill=" + encodeURIComponent(skill)
            : "/api/users";

        const response = await fetch(API_URL + endpoint, {
            credentials: "include",
            cache: "no-store"
        });

        if (currentSearch !== searchVersion) return;

        if (response.status === 401) {
            if (!window.SkillSwapSession?.isRedirecting?.()) { window.location.replace("login.html"); }
            return;
        }

        if (!response.ok) {
            throw new Error("Search request failed.");
        }

        const data = await response.json();

        if (currentSearch !== searchVersion) return;

        if (!Array.isArray(data.users)) {
            throw new Error("Unexpected search response.");
        }

        let users = data.users;

        // Filter students by major.
        if (major) {
            users = users.filter(user =>
                (user.major || "").trim().toLowerCase() ===
                major.toLowerCase()
            );
        }

        // Retrieve ratings from the ranking API.
        try {
            const ratingResponse = await fetch(
                API_URL + "/api/rankings",
                {
                    credentials: "include",
                    cache: "no-store"
                }
            );

            if (currentSearch !== searchVersion) return;

            if (ratingResponse.status === 401) {
                if (!window.SkillSwapSession?.isRedirecting?.()) { window.location.replace("login.html"); }
                return;
            }

            if (!ratingResponse.ok) {
                throw new Error("Ratings unavailable.");
            }

            const ratingData = await ratingResponse.json();

            if (!ratingData || !Array.isArray(ratingData.rankings)) {
    throw new Error("Unexpected ranking response.");
}

const ratings = new Map();

for (const user of ratingData.rankings) {
    if (!user || typeof user !== "object") continue;

    const id = Number(user.id);
    const rating = Number(user.averageRating);
    const reviews = Number(user.totalReviews);

    if (
        !Number.isSafeInteger(id) ||
        id <= 0 ||
        user.averageRating == null ||
        !Number.isFinite(rating) ||
        rating < 0 ||
        rating > 5 ||
        !Number.isSafeInteger(reviews) ||
        reviews <= 0
    ) {
        continue;
    }

    ratings.set(String(id), {
        averageRating: rating,
        totalReviews: reviews
    });
}

            users = users.map(user => {
                const rating = ratings.get(String(user.id));

                return {
                    ...user,
                    averageRating: rating
                        ? Number(rating.averageRating) : 0,
                    totalReviews: rating
                        ? Number(rating.totalReviews) : 0
                };
            });

        } catch (error) {
            if (currentSearch !== searchVersion) return;

            if (minRating) {
                showBrowseError(
                    searchStatus,
                    "Ratings are unavailable. Please try again or remove the rating filter."
                );
                return;
            }

            users = users.map(user => ({
                ...user,
                ratingUnavailable: true
            }));
        }

        if (currentSearch !== searchVersion) return;

        // Filter students by minimum rating.
        if (minRating) {
            users = users.filter(user =>
                user.totalReviews > 0 &&
                user.averageRating >= Number(minRating)
            );
        }

        if (users.length === 0) {
            showEmptyState(
                searchResults,
                "No students found",
                "Try changing or removing some of your filters."
            );

            showBrowseStatus(searchStatus, "0 students found.");
            return;
        }

        users.forEach(function(user) {
            const card = createStudentCard(user);

            const rating = document.createElement("p");
            rating.className = "search-student-rating";

            if (user.ratingUnavailable) {
                rating.textContent = "Rating unavailable";
            } else if (user.totalReviews > 0) {
                rating.textContent =
                    "★ " + user.averageRating.toFixed(1) +
                    "/5 (" + user.totalReviews +
                    (user.totalReviews === 1 ? " review)" : " reviews)");
            } else {
                rating.textContent = "Not rated yet";
            }

            card.insertBefore(rating, card.lastElementChild);
            searchResults.appendChild(card);
        });

        showBrowseStatus(
            searchStatus,
            users.length +
            (users.length === 1 ? " student found." : " students found.")
        );

    } catch (error) {
        if (currentSearch !== searchVersion) return;

        console.error("Student search error:", error);
        searchResults.replaceChildren();

        showRetryButton(
            searchStatus,
            getBrowseErrorMessage(error, "search students"),
            function() {
                searchStudents(skill, major, minRating);
            }
        );
    }
}
// =========================
// SEARCH FORM
// =========================

if (searchForm) {
    searchForm.addEventListener("submit", function (event) {
        event.preventDefault();

        const skill = skillSearch.value.trim();
        const major = majorFilter.value;
        const minRating = ratingFilter.value;

        searchStudents(skill, major, minRating);
    });
}
