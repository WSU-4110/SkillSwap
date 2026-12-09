"use strict";

(function () {
    const API_URL = "http://localhost:3000/api";

    function validateReport(userId, currentUserId, reason) {
        if (!Number.isInteger(userId) ||
            userId <= 0 || userId > 2147483647) {
            return "Invalid student profile.";
        }

        if (userId === currentUserId) {
            return "You cannot report your own profile.";
        }

        if (typeof reason !== "string" ||
            !reason.trim() || reason.trim().length > 500) {
            return "Please enter a reason between 1 and 500 characters.";
        }

        return "";
    }

    async function submitReport(userId, reason) {
        const response = await fetch(`${API_URL}/reports`, {
            method: "POST",
            credentials: "include",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                reportedUserId: userId,
                reason: reason.trim()
            })
        });

        if (response.status === 401) {
            window.location.href = "login.html";
            return false;
        }

        if (!response.ok) {
            const data = await response.json().catch(() => ({}));
            throw new Error(
                data.message || "Could not submit report. Please try again."
            );
        }

        return true;
    }

    async function initializeReportForm() {
        const button = document.getElementById("report-user-button");
        const dialog = document.getElementById("report-dialog");
        const form = document.getElementById("report-form");
        const reason = document.getElementById("report-reason");
        const counter = document.getElementById("report-character-count");
        const status = document.getElementById("report-status");
        const result = document.getElementById("report-result");
        const submit = document.getElementById("submit-report-button");
        const cancel = document.getElementById("cancel-report-button");

        if (!button || !dialog || !form) return;

        const userId = Number(
            new URLSearchParams(window.location.search).get("id")
        );

        if (!Number.isInteger(userId) ||
            userId <= 0 || userId > 2147483647) return;

        let currentUserId;
        let submitting = false;

        try {
            const response = await fetch(`${API_URL}/profile`, {
                credentials: "include",
                cache: "no-store"
            });

            if (!response.ok) return;

            const data = await response.json();
            currentUserId = Number(data.profile?.id);

            if (!Number.isInteger(currentUserId) ||
                currentUserId <= 0 ||
                currentUserId === userId) return;

            button.hidden = false;
        } catch (error) {
            return;
        }

        button.addEventListener("click", function () {
            form.reset();
            counter.textContent = "0 / 500";
            status.textContent = "";
            result.textContent = "";
            dialog.showModal();
        });

        reason.addEventListener("input", function () {
            counter.textContent =
                `${reason.value.length} / ${reason.maxLength}`;
        });

        cancel.addEventListener("click", function () {
            if (!submitting) dialog.close();
        });

        dialog.addEventListener("cancel", function (event) {
            if (submitting) event.preventDefault();
        });

        form.addEventListener("submit", async function (event) {
            event.preventDefault();

            if (submitting) return;

            const validation = validateReport(
                userId, currentUserId, reason.value
            );

            if (validation) {
                status.textContent = validation;
                status.className = "report-error";
                return;
            }

            submitting = true;
            submit.disabled = true;
            cancel.disabled = true;
            reason.disabled = true;
            status.className = "";
            status.textContent = "Submitting report...";

            try {
                const success = await submitReport(userId, reason.value);

                if (success) {
                    form.reset();
                    dialog.close();
                    result.textContent = "Report submitted successfully.";
                }
            } catch (error) {
                status.textContent = error instanceof TypeError
                    ? "Unable to connect to the server. Please try again."
                    : error.message;
                status.className = "report-error";
            } finally {
                submitting = false;
                submit.disabled = false;
                cancel.disabled = false;
                reason.disabled = false;
            }
        });
    }

    if (typeof module !== "undefined" && module.exports) {
        module.exports = { validateReport, submitReport };
    } else {
        initializeReportForm();
    }
})();
