"use strict";

const API_URL = "http://localhost:3000";

const meetingsList = document.getElementById("meetings-list");
const meetingsStatus = document.getElementById("meetings-status");

let allMeetings = [];
let currentFilter = "all";

// =========================
// FR13: LOAD MEETINGS
// =========================

async function loadMeetings() {
    meetingsStatus.textContent = "Loading meetings...";
    meetingsStatus.style.color = "";

    try {
        const response = await fetch(`${API_URL}/api/meetings`, {
            credentials: "include",
            cache: "no-store"
        });

        if (response.status === 401) {
            if (!window.SkillSwapSession?.isRedirecting?.()) { window.location.replace("login.html"); }
            return;
        }

        if (!response.ok) {
            throw new Error("Unable to load meetings.");
        }

        const data = await response.json();

        if (!Array.isArray(data.meetings)) {
            throw new Error("Invalid meetings response.");
        }

        allMeetings = data.meetings;

        updateMeetingCounts();
        displayMeetings();

        meetingsStatus.textContent = "";

    } catch (error) {
        meetingsStatus.textContent =
            "Could not load meetings. Please try again.";

        meetingsStatus.style.color = "#991b1b";
        console.error(error);
    }
}

// =========================
// MEETING SUMMARY COUNTERS
// =========================

function updateMeetingCounts() {
    document.getElementById("upcoming-count").textContent =
        allMeetings.filter(meeting =>
            meeting.status === "scheduled" &&
            new Date(meeting.startsAt).getTime() > Date.now()
        ).length;

    document.getElementById("completed-count").textContent =
        allMeetings.filter(meeting =>
            meeting.status === "completed"
        ).length;

    document.getElementById("cancelled-count").textContent =
        allMeetings.filter(meeting =>
            meeting.status === "cancelled"
        ).length;
}

// =========================
// DISPLAY MEETINGS
// =========================

function displayMeetings() {
    meetingsList.replaceChildren();

    const filteredMeetings = allMeetings.filter(meeting =>
        currentFilter === "all" ||
        meeting.status === currentFilter
    );

    if (filteredMeetings.length === 0) {
        const emptyState = document.createElement("div");
        emptyState.className = "meeting-empty-state";
        emptyState.textContent = "No meetings found.";
        meetingsList.appendChild(emptyState);
        return;
    }

    for (const meeting of filteredMeetings) {
        const card = document.createElement("article");
        card.className = "meeting-card";

        const heading = document.createElement("h3");
        heading.textContent = "Skill Swap Meeting #" + meeting.id;

        const status = document.createElement("span");
        status.className = "meeting-status-badge " + meeting.status;
        status.textContent =
            meeting.status.charAt(0).toUpperCase() +
            meeting.status.slice(1);

        const meetingDate = new Date(meeting.startsAt);

        const date = document.createElement("p");
        date.textContent = "Date: " +
            meetingDate.toLocaleDateString("en-US", {
                weekday: "long",
                month: "long",
                day: "numeric",
                year: "numeric"
            });

        const time = document.createElement("p");
        time.textContent = "Time: " +
            meetingDate.toLocaleTimeString("en-US", {
                hour: "numeric",
                minute: "2-digit"
            });

        const details = document.createElement("p");
        details.textContent = "Details: " +
            (meeting.details || "No additional details.");

        card.append(heading, status, date, time, details);


        if (meeting.status === "scheduled") {
    const actions = document.createElement("div");
    actions.className = "meeting-card-actions";

    const rescheduleButton = document.createElement("button");
    rescheduleButton.type = "button";
    rescheduleButton.className = "swap-request-button";
    rescheduleButton.textContent = "Reschedule";

    rescheduleButton.addEventListener("click", () => {
        openRescheduleDialog(meeting);
    });

    const cancelButton = document.createElement("button");
    cancelButton.type = "button";
    cancelButton.className = "reject-request-button";
    cancelButton.textContent = "Cancel Meeting";

    cancelButton.addEventListener("click", () => {
        if (confirm("Are you sure you want to cancel this meeting?")) {
            updateMeetingStatus(meeting.id, "cancel");
        }
    });

    actions.append(rescheduleButton, cancelButton);

    if (meetingDate.getTime() <= Date.now()) {
        const completeButton = document.createElement("button");
        completeButton.type = "button";
        completeButton.className = "swap-request-button";
        completeButton.textContent = "Mark as Completed";

        completeButton.addEventListener("click", () => {
            updateMeetingStatus(meeting.id, "complete");
        });

        actions.appendChild(completeButton);
    }

    card.appendChild(actions);
}

        meetingsList.appendChild(card);
    }
}

// =========================
// MEETING FILTERS
// =========================

document.querySelectorAll(".meeting-filters button")
    .forEach(button => {
        button.addEventListener("click", () => {
            currentFilter = button.dataset.filter;

            document.querySelectorAll(".meeting-filters button")
                .forEach(item => {
                    item.classList.toggle("active", item === button);
                    item.setAttribute(
                        "aria-pressed",
                        String(item === button)
                    );
                });

            displayMeetings();
        });
    });

    // =========================
// UPDATE MEETING STATUS
// =========================

async function updateMeetingStatus(meetingId, action) {
    if (!["cancel", "complete"].includes(action)) return;

    meetingsStatus.textContent = "Updating meeting...";
    meetingsStatus.style.color = "";

    const buttons = document.querySelectorAll(
        ".meeting-card-actions button"
    );

    buttons.forEach(button => button.disabled = true);

    try {
        const response = await fetch(
            `${API_URL}/api/meetings/${meetingId}/${action}`,
            {
                method: "PATCH",
                credentials: "include"
            }
        );

        if (response.status === 401) {
            if (!window.SkillSwapSession?.isRedirecting?.()) { window.location.replace("login.html"); }
            return;
        }

        if (!response.ok) {
            const data = await response.json().catch(() => ({}));

            throw new Error(
                data.message || "Unable to update meeting."
            );
        }

        await loadMeetings();

        if (!meetingsStatus.textContent) {
            meetingsStatus.textContent = action === "cancel"
                ? "Meeting cancelled successfully!"
                : "Meeting completed successfully!";

            meetingsStatus.style.color = "#006B3F";
        }

    } catch (error) {
        meetingsStatus.textContent =
            error instanceof TypeError
                ? "Unable to connect. Please try again."
                : error.message;

        meetingsStatus.style.color = "#991b1b";

    } finally {
        buttons.forEach(button => button.disabled = false);
    }
}

// =========================
// RESCHEDULE MEETING
// =========================

const rescheduleDialog = document.getElementById("reschedule-dialog");
const rescheduleForm = document.getElementById("reschedule-form");
const rescheduleStatus = document.getElementById("reschedule-status");

let selectedMeetingId = null;

function formatLocalDate(date) {
    return date.getFullYear() + "-" +
        String(date.getMonth() + 1).padStart(2, "0") + "-" +
        String(date.getDate()).padStart(2, "0");
}

function openRescheduleDialog(meeting) {
    selectedMeetingId = meeting.id;

    const date = new Date(meeting.startsAt);

    document.getElementById("reschedule-date").min =
        formatLocalDate(new Date());

    document.getElementById("reschedule-date").value =
        formatLocalDate(date);

    document.getElementById("reschedule-time").value =
        String(date.getHours()).padStart(2, "0") + ":" +
        String(date.getMinutes()).padStart(2, "0");

    document.getElementById("reschedule-details").value =
        meeting.details || "";

    rescheduleStatus.textContent = "";

    rescheduleDialog.showModal();
}

document.getElementById("close-reschedule")
    .addEventListener("click", () => {
        rescheduleDialog.close();
    });

rescheduleForm.addEventListener("submit", async event => {
    event.preventDefault();

    const date = document.getElementById("reschedule-date").value;
    const time = document.getElementById("reschedule-time").value;
    const details = document.getElementById("reschedule-details").value.trim();

    const newDate = new Date(`${date}T${time}`);

    const saveButton = document.getElementById("save-reschedule");
    const closeButton = document.getElementById("close-reschedule");

    if (
        Number.isNaN(newDate.getTime()) ||
        newDate.getTime() <= Date.now()
    ) {
        rescheduleStatus.textContent =
            "Please select a future date and time.";

        rescheduleStatus.style.color = "#991b1b";
        return;
    }

    saveButton.disabled = true;
    closeButton.disabled = true;
    saveButton.textContent = "Saving...";
    rescheduleStatus.textContent = "";

    try {
        const response = await fetch(
            `${API_URL}/api/meetings/${selectedMeetingId}`,
            {
                method: "PATCH",
                credentials: "include",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    startsAt: newDate.toISOString(),
                    details: details
                })
            }
        );

        if (response.status === 401) {
            if (!window.SkillSwapSession?.isRedirecting?.()) { window.location.replace("login.html"); }
            return;
        }

        if (!response.ok) {
            const data = await response.json().catch(() => ({}));

            throw new Error(
                data.message || "Unable to reschedule meeting."
            );
        }

        rescheduleDialog.close();

        await loadMeetings();

        if (!meetingsStatus.textContent) {
            meetingsStatus.textContent =
                "Meeting rescheduled successfully!";

            meetingsStatus.style.color = "#006B3F";
        }

    } catch (error) {
        rescheduleStatus.textContent =
            error instanceof TypeError
                ? "Unable to connect. Please try again."
                : error.message;

        rescheduleStatus.style.color = "#991b1b";

    } finally {
        saveButton.disabled = false;
        closeButton.disabled = false;
        saveButton.textContent = "Save Changes";
    }
});

// =========================
// LOGOUT
// =========================

document.getElementById("logout-btn")
    .addEventListener("click", async () => {
        const button = document.getElementById("logout-btn");

        button.disabled = true;

        try {
            const response = await fetch(`${API_URL}/api/logout`, {
                method: "POST",
                credentials: "include"
            });

            if (!response.ok) {
                throw new Error("Logout failed.");
            }

            if (!window.SkillSwapSession?.isRedirecting?.()) { window.location.replace("login.html"); }

        } catch (error) {
            alert("Could not log out. Please try again.");
            button.disabled = false;
        }
    });

// =========================
// INITIALIZE DASHBOARD
// =========================

loadMeetings();