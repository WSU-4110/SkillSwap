
"use strict";

(function () {
    const API_URL = "http://localhost:3000";
    const WARNING_TIME = 5 * 60 * 1000;

    let warningTimer;
    let expirationTimer;
    let redirecting = false;

    const originalFetch = window.fetch.bind(window);

    function clearTimers() {
        clearTimeout(warningTimer);
        clearTimeout(expirationTimer);
    }

    function redirectToLogin(reason) {
        if (redirecting) return;

        redirecting = true;
        clearTimers();

        window.location.replace(
            "login.html?reason=" + encodeURIComponent(reason)
        );
    }

    function showSessionWarning() {
        if (document.getElementById("session-warning")) {
            return;
        }

        const banner = document.createElement("div");
        banner.id = "session-warning";
        banner.className = "session-warning";
        banner.setAttribute("role", "alert");

        const message = document.createElement("span");
        message.textContent =
            "Your session will expire soon. Please save your work.";

        const dismissButton = document.createElement("button");
        dismissButton.type = "button";
        dismissButton.textContent = "Dismiss";

        dismissButton.addEventListener("click", function () {
            banner.remove();
        });

        banner.appendChild(message);
        banner.appendChild(dismissButton);
        document.body.prepend(banner);
    }

    function scheduleExpiration(expiresAt) {
        clearTimers();

        if (expiresAt - Date.now() > WARNING_TIME) {
            document.getElementById("session-warning")?.remove();
        }

        if (!Number.isFinite(expiresAt)) {
            return;
        }

        const remaining = expiresAt - Date.now();

        if (remaining <= 0) {
            redirectToLogin("expired");
            return;
        }

        warningTimer = setTimeout(
            showSessionWarning,
            Math.max(0, remaining - WARNING_TIME)
        );

        expirationTimer = setTimeout(function () {
            redirectToLogin("expired");
        }, remaining);
    }

    async function checkSession() {
        if (redirecting) return;

        try {
            const response = await originalFetch(
                `${API_URL}/api/session`,
                {
                    credentials: "include",
                    cache: "no-store"
                }
            );

            if (response.status === 401) {
                redirectToLogin("expired");
                return;
            }

            // Preserve existing authentication until the API is available.
            if (response.status === 404) {
                return;
            }

            if (!response.ok) {
                throw new Error("Session check failed");
            }

            const session = await response.json();

            scheduleExpiration(
                session.effectiveExpiresAt ??
                session.absoluteExpiresAt
            );

        } catch (error) {
            console.error("Session check failed:", error);
        }
    }

    // Handle unauthorized responses from SkillSwap API requests.
    window.fetch = async function (input, options) {
        const response = await originalFetch(input, options);

        const requestUrl = new URL(
            typeof input === "string" ? input :
                input instanceof URL ? input.href : input.url,
            window.location.href
        );

        const isSkillSwapAPI =
            requestUrl.origin === API_URL &&
            requestUrl.pathname.startsWith("/api/");

        if (isSkillSwapAPI && response.status === 401) {
            redirectToLogin("unauthorized");
        } else if (isSkillSwapAPI && response.ok && !redirecting) {
            await checkSession();
        }

        return response;
    };

    window.addEventListener("focus", checkSession);

    document.addEventListener("visibilitychange", function () {
        if (document.visibilityState === "visible") {
            checkSession();
        }
    });

    window.addEventListener("pagehide", clearTimers);
    window.addEventListener("pageshow", checkSession);

    window.SkillSwapSession = {
        checkSession,
        isRedirecting: () => redirecting,
        redirectToLogin,
        clearTimers
    };
})();
