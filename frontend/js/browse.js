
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
    card.className = "skills-box";
    card.style.marginBottom = "20px";

    const heading = document.createElement("h3");
    heading.textContent = user.name || "Unknown student";

    const major = document.createElement("p");
    major.textContent = user.major || "Major not provided.";

    card.append(heading, major);

    if (
        Array.isArray(user.matchingSkills) &&
        user.matchingSkills.length
    ) {
        const skills = document.createElement("p");
        skills.textContent =
            "Matching skills: " + user.matchingSkills.join(", ");

        card.appendChild(skills);
    }

    const link = document.createElement("a");
    link.href =
        "user-profile.html?id=" + encodeURIComponent(user.id);

    link.textContent = "View Profile";
    card.appendChild(link);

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

    button.addEventListener("click", function() {
        button.disabled = true;
        button.textContent = "Retrying...";
        retryAction();
    });

    status.append(text, button);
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
            window.location.replace("login.html");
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

        data.users.forEach(function(user) {
            list.appendChild(createStudentCard(user));
        });

        showBrowseStatus(status, "");

    } catch (error) {
        console.error("Student loading error:", error);

        list.replaceChildren();

        showRetryButton(
            status,
            getBrowseErrorMessage(error, "load students"),
            function() {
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
            window.location.replace("login.html");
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
    clearSearchButton.addEventListener("click", function() {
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
            window.location.replace("login.html");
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
                window.location.replace("login.html");
                return;
            }

            if (!ratingResponse.ok) {
                throw new Error("Ratings unavailable.");
            }

            const ratingData = await ratingResponse.json();

            const ratings = new Map(
                ratingData.rankings.map(user => [
                    String(user.id), user
                ])
            );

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
    searchForm.addEventListener("submit", function(event) {
        event.preventDefault();

        const skill = skillSearch.value.trim();
        const major = majorFilter.value;
        const minRating = ratingFilter.value;

        searchStudents(skill, major, minRating);
    });
}