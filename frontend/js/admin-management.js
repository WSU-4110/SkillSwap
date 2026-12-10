"use strict";

(function () {
    const API_URL = "http://localhost:3000/api/admin";

    function validateId(id) {
        if (!Number.isInteger(id) || id <= 0 || id > 2147483647) {
            throw new Error("Invalid ID.");
        }
    }

    async function apiRequest(path, method = "GET", body) {
        const options = {
            method,
            credentials: "include",
            cache: "no-store"
        };

        if (body !== undefined) {
            options.headers = {
                "Content-Type": "application/json"
            };
            options.body = JSON.stringify(body);
        }

        const response = await fetch(API_URL + path, options);

        if (response.status === 401) {
            throw new Error("Please log in again.");
        }

        if (response.status === 403) {
            throw new Error("Administrator access required.");
        }

        if (!response.ok) {
            const data = await response.json().catch(() => ({}));
            throw new Error(data.message || "Request failed.");
        }

        if (response.status === 204) {
            return null;
        }

        return response.json();
    }

    async function fetchUsers() {
        const data = await apiRequest("/users");

        if (!Array.isArray(data.users)) {
            throw new Error("Invalid user list.");
        }

        return data.users;
    }

    async function fetchReports() {
        const data = await apiRequest("/reports");

        if (!Array.isArray(data.reports)) {
            throw new Error("Invalid report list.");
        }

        return data.reports;
    }

    async function updateUser(id, suspended) {
        validateId(id);

        if (typeof suspended !== "boolean") {
            throw new Error("Invalid suspension setting.");
        }

        return apiRequest(
            "/users/" + id,
            "PATCH",
            { suspended }
        );
    }

    async function resolveReport(id) {
        validateId(id);

        return apiRequest(
            "/reports/" + id,
            "PATCH",
            { status: "resolved" }
        );
    }

    function addCell(row, value) {
        const cell = document.createElement("td");
        cell.textContent = String(value ?? "");
        row.appendChild(cell);
        return cell;
    }

    function renderEmpty(table, message, columns) {
        const row = document.createElement("tr");
        const cell = addCell(row, message);
        cell.colSpan = columns;
        table.appendChild(row);
    }

    function renderUsers(users) {
        const table = document.getElementById("admin-users");
        table.replaceChildren();

        if (!users.length) {
            renderEmpty(table, "No users found.", 5);
            return;
        }

        users.forEach(user => {
            const row = document.createElement("tr");

            addCell(row, user.id);
            addCell(row, user.name);
            addCell(row, user.isAdmin ? "Admin" : "Student");
            addCell(row, user.suspended ? "Suspended" : "Active");

            const action = addCell(row, "");

            if (!user.isAdmin) {
                const button = document.createElement("button");
                button.type = "button";

                button.textContent = user.suspended
                    ? "Reactivate" : "Suspend";

                if (!user.suspended) {
                    button.className = "suspend";
                }

                button.setAttribute(
                    "aria-label",
                    button.textContent + " " + user.name
                );

                button.addEventListener("click", async () => {
                    if (!window.confirm(
                        button.textContent + " this account?"
                    )) return;

                    await performAction(button, () =>
                        updateUser(Number(user.id), !user.suspended)
                    );
                });

                action.appendChild(button);
            } else {
                action.textContent = "Protected";
            }

            table.appendChild(row);
        });
    }

    function renderReports(reports) {
        const table = document.getElementById("admin-reports");
        table.replaceChildren();

        if (!reports.length) {
            renderEmpty(table, "No reports found.", 6);
            return;
        }

        reports.forEach(report => {
            const row = document.createElement("tr");

            addCell(row, report.id);
            addCell(row, report.reporterId);
            addCell(row, report.reportedUserId);
            addCell(row, report.reason);
            addCell(row, report.status);

            const action = addCell(row, "");

            if (report.status === "open") {
                const button = document.createElement("button");
                button.type = "button";
                button.textContent = "Resolve";

                button.setAttribute(
                    "aria-label",
                    "Resolve report " + report.id
                );

                button.addEventListener("click", async () => {
                    if (!window.confirm("Resolve this report?")) {
                        return;
                    }

                    await performAction(button, () =>
                        resolveReport(Number(report.id))
                    );
                });

                action.appendChild(button);
            } else {
                action.textContent = "No action needed";
            }

            table.appendChild(row);
        });
    }

    let busy = false;

    async function performAction(button, action) {
        if (busy) return;

        busy = true;
        button.disabled = true;

        const status = document.getElementById("management-status");
        const refresh = document.getElementById("management-refresh");

        refresh.disabled = true;
        status.textContent = "Updating...";

        try {
            await action();
            await loadManagement("Update completed successfully.");
        } catch (error) {
            status.textContent = error.message;
        } finally {
            busy = false;
            button.disabled = false;
            refresh.disabled = false;
        }
    }

    async function loadManagement(message = "") {
        const status = document.getElementById("management-status");
        const content = document.getElementById("management-content");

        content.hidden = true;
        status.textContent = "Loading...";

        try {
            const [users, reports] = await Promise.all([
                fetchUsers(),
                fetchReports()
            ]);

            renderUsers(users);
            renderReports(reports);

            content.hidden = false;
            status.textContent = message;
        } catch (error) {
            status.textContent = error.message;
        }
    }

    if (typeof module !== "undefined" && module.exports) {
        module.exports = {
            validateId,
            apiRequest,
            fetchUsers,
            fetchReports,
            updateUser,
            resolveReport
        };
    } else {
        document.getElementById("management-refresh")
            .addEventListener("click", async () => {
                if (busy) return;

                busy = true;
                const refresh = document.getElementById(
                    "management-refresh"
                );

                refresh.disabled = true;

                try {
                    await loadManagement();
                } finally {
                    busy = false;
                    refresh.disabled = false;
                }
            });

        loadManagement();
    }
})();
