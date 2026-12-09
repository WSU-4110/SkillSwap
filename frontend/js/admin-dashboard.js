"use strict";

(function () {
    const API_URL = "http://localhost:3000/api/admin";

    function normalizeStats(data) {
        const keys = [
            "totalUsers",
            "suspendedUsers",
            "openReports"
        ];

        const stats = {};

        for (const key of keys) {
            const value = data?.[key];

            if (
                (typeof value !== "number" &&
                 typeof value !== "string") ||
                String(value).trim() === "" ||
                !Number.isSafeInteger(Number(value)) ||
                Number(value) < 0
            ) {
                throw new Error("Invalid dashboard statistics.");
            }

            stats[key] = Number(value);
        }

        return stats;
    }

    async function fetchStats() {
        const response = await fetch(`${API_URL}/stats`, {
            credentials: "include",
            cache: "no-store"
        });

        if (response.status === 401) {
            throw new Error("Please log in again.");
        }

        if (response.status === 403) {
            throw new Error("Administrator access required.");
        }

        if (!response.ok) {
            throw new Error("Could not load dashboard statistics.");
        }

        return normalizeStats(await response.json());
    }

    async function loadDashboard() {
        const status = document.getElementById("admin-status");
        const content = document.getElementById("admin-content");
        const retry = document.getElementById("admin-retry");

        content.hidden = true;
        retry.hidden = true;
        status.textContent = "Loading dashboard...";

        try {
            const stats = await fetchStats();

            document.getElementById("total-users").textContent =
                stats.totalUsers;

            document.getElementById("suspended-users").textContent =
                stats.suspendedUsers;

            document.getElementById("open-reports").textContent =
                stats.openReports;

            status.textContent = "";
            content.hidden = false;
        } catch (error) {
            status.textContent = error.message;
            retry.hidden = false;
        }
    }

    if (typeof module !== "undefined" && module.exports) {
        module.exports = {
            normalizeStats,
            fetchStats
        };
    } else {
        document.getElementById("admin-retry")
            .addEventListener("click", loadDashboard);

        loadDashboard();
    }
})();
