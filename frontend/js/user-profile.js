"use strict";

async function loadUserProfile() {
    const status = document.getElementById("user-profile-status");
    const content = document.getElementById("user-profile-content");
    const messageButton = document.getElementById("message-user-button");
    const requestButton = document.getElementById("send-request-button");
    const requestStatus = document.getElementById("request-status");

    const params = new URLSearchParams(window.location.search);
    const userId = params.get("id");

    content.hidden = true;
    messageButton.hidden = true;
    requestButton.hidden = true;

    // Validate student ID.
    if (!userId || !/^[1-9]\d*$/.test(userId)) {
        status.textContent = "Invalid student profile.";
        return;
    }

    status.textContent = "Loading profile...";

    try {
        const response = await fetch(
            "http://localhost:3000/api/users/" +
                encodeURIComponent(userId) +
                "/profile",
            {
                credentials: "include",
                cache: "no-store"
            }
        );

        if (response.status === 401) {
            if (!window.SkillSwapSession?.isRedirecting?.()) { window.location.href = "login.html"; }
            return;
        }

        if (response.status === 404) {
            status.textContent =
                "This user's profile could not be found.";
            return;
        }

        if (!response.ok) {
            throw new Error("Could not load profile.");
        }

        const data = await response.json();
        const user = data.profile;

        if (!user || typeof user.name !== "string") {
            throw new Error("Unexpected profile response.");
        }

        // =========================
        // STUDENT INFORMATION
        // =========================

        document.getElementById("user-name").textContent =
            user.name;

        document.getElementById("user-bio").textContent =
            user.bio || "No bio provided.";

        const major = document.getElementById("user-major");

        major.textContent =
            user.major || "Major not provided.";

        major.hidden = false;

        // =========================
        // TEACHING AND LEARNING SKILLS
        // =========================

        function displaySkills(listId, skills) {
            const list = document.getElementById(listId);

            list.replaceChildren();

            const names =
                Array.isArray(skills) && skills.length > 0
                    ? skills
                    : ["No skills added yet."];

            names.forEach(function (name) {
                const item = document.createElement("li");

                item.textContent = name;

                list.appendChild(item);
            });
        }

        displaySkills("user-teach-skills", user.teachSkills);
        displaySkills("user-learn-skills", user.learnSkills);

        document.querySelector(".profile-skills").hidden = false;

        // =========================
        // PROFILE IMAGE AND INITIALS
        // =========================

        const image =
            document.getElementById("user-profile-image");

        const fallback =
            document.getElementById("profile-avatar-fallback");

        fallback.textContent = user.name.trim()
            .split(/\s+/)
            .filter(Boolean)
            .slice(0, 2)
            .map(word => word.charAt(0).toUpperCase())
            .join("") || "?";

        fallback.hidden = false;
        image.hidden = true;

        image.onload = function () {
            image.hidden = false;
            fallback.hidden = true;
        };

        image.onerror = function () {
            image.hidden = true;
            fallback.hidden = false;
        };

        image.alt = user.name + "'s profile picture";

        image.src =
            "http://localhost:3000/api/users/" +
            encodeURIComponent(userId) +
            "/profile/image";

        document.title = user.name + " - SkillSwap";

        status.textContent = "";
        content.hidden = false;

        // =========================
        // CHECK CONNECTION STATUS
        // =========================

        try {
            const requestsResponse = await fetch(
                "http://localhost:3000/api/requests",
                {
                    credentials: "include",
                    cache: "no-store"
                }
            );

            if (requestsResponse.status === 401) {
                if (!window.SkillSwapSession?.isRedirecting?.()) { window.location.href = "login.html"; }
                return;
            }

            if (!requestsResponse.ok) {
                throw new Error("Could not check connections.");
            }

            const requestsData = await requestsResponse.json();

            if (!Array.isArray(requestsData.requests)) {
                throw new Error("Unexpected requests response.");
            }

            const related = requestsData.requests.filter(r =>
                Number(r.senderId) === Number(userId) ||
                Number(r.recipientId) === Number(userId)
            );

            const accepted = related.some(
                r => r.status === "accepted"
            );

            const pending = related.some(
                r => r.status === "pending"
            );

            requestButton.hidden = false;
            requestButton.disabled = false;
            requestButton.textContent = "Send Swap Request";

            if (accepted) {
                requestButton.textContent = "Connected";
                requestButton.disabled = true;

                messageButton.href =
                    "messages.html?userId=" +
                    encodeURIComponent(userId);

                messageButton.hidden = false;

            } else if (pending) {
                requestButton.textContent = "Request Sent";
                requestButton.disabled = true;
            }

        } catch (error) {
            console.error("Connection status error:", error);

            requestButton.hidden = true;
            messageButton.hidden = true;

            requestStatus.textContent =
                "Could not check connection status. Please refresh.";

            return;
        }

        // =========================
        // SEND SWAP REQUEST
        // =========================

        requestButton.onclick = async function () {
            requestButton.disabled = true;
            requestStatus.textContent = "Sending request...";

            try {
                const response = await fetch(
                    "http://localhost:3000/api/requests",
                    {
                        method: "POST",
                        credentials: "include",
                        headers: {
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify({
                            recipientId: Number(userId)
                        })
                    }
                );

                if (response.status === 401) {
                    if (!window.SkillSwapSession?.isRedirecting?.()) { window.location.href = "login.html"; }
                    return;
                }

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(
                        data.message || "Could not send request."
                    );
                }

                requestStatus.textContent = "Swap request sent!";
                requestButton.textContent = "Request Sent";

            } catch (error) {
                console.error("Swap request error:", error);

                requestStatus.textContent =
                    error.message || "Could not send request.";

                requestButton.disabled = false;
            }
        };

    } catch (error) {
        console.error("Profile loading error:", error);

        status.textContent =
            "Could not load this profile. Please try refreshing.";
    }
}

loadUserProfile();