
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

const searchResults =
    document.getElementById("search-results");

const searchStatus =
    document.getElementById("search-status");

const clearSearchButton =
    document.getElementById("clear-search");

// Prevent old searches from replacing newer results.
let searchVersion = 0;

// =========================
// CLEAR SEARCH BUTTON
// =========================

if (clearSearchButton) {
    clearSearchButton.addEventListener("click", function() {
        searchVersion++;

        skillSearch.value = "";
        searchResults.replaceChildren();
        showBrowseStatus(searchStatus, "");

        skillSearch.focus();
    });
}

// =========================
// SEARCH API
// =========================

async function searchStudents(skill) {
    const currentSearch = ++searchVersion;

    searchResults.replaceChildren();

    showBrowseStatus(
        searchStatus,
        "Searching students..."
    );

    try {
        const response = await fetch(
            API_URL + "/api/users/search?skill=" +
                encodeURIComponent(skill),
            {
                credentials: "include",
                cache: "no-store"
            }
        );

        // Ignore outdated search results.
        if (currentSearch !== searchVersion) return;

        if (response.status === 401) {
            window.location.replace("login.html");
            return;
        }

        if (!response.ok) {
            throw new Error(
                "Search request failed: " + response.status
            );
        }

        const data = await response.json();

        if (currentSearch !== searchVersion) return;

        if (!Array.isArray(data.users)) {
            throw new Error("Unexpected search response.");
        }

        if (data.users.length === 0) {
            showEmptyState(
                searchResults,
                "No students found",
                "We couldn't find anyone matching \"" +
                skill +
                "\". Try searching for a different skill!"
            );

            showBrowseStatus(searchStatus, "");
            return;
        }

        data.users.forEach(function(user) {
            searchResults.appendChild(
                createStudentCard(user)
            );
        });

        showBrowseStatus(
            searchStatus,
            data.users.length + " student(s) found."
        );

    } catch (error) {
        if (currentSearch !== searchVersion) return;

        console.error("Student search error:", error);

        searchResults.replaceChildren();

        showRetryButton(
            searchStatus,
            getBrowseErrorMessage(error, "search students"),
            function() {
                searchStudents(skill);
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

        if (!skill) {
            showBrowseError(
                searchStatus,
                "Please enter a skill before searching."
            );
            return;
        }

        searchStudents(skill);
    });
}
