const fs = require("fs");
const path = require("path");

const source = fs.readFileSync(
    path.join(__dirname, "../js/session-management.js"),
    "utf8"
);

describe("Session Management UI", () => {
    let originalFetch;

    beforeEach(() => {
        jest.useFakeTimers();
        document.body.innerHTML = "";
        originalFetch = jest.fn();
        window.fetch = originalFetch;
        window.eval(source);
    });

    afterEach(() => {
        window.SkillSwapSession.clearTimers();
        jest.clearAllTimers();
        jest.useRealTimers();
    });

    test("checks the session using credentials", async () => {
        originalFetch.mockResolvedValue({
            ok: true,
            status: 200,
            json: async () => ({
                absoluteExpiresAt: Date.now() + 600000
            })
        });

        await window.SkillSwapSession.checkSession();

        expect(originalFetch).toHaveBeenCalledWith(
            "http://localhost:3000/api/session",
            {
                credentials: "include",
                cache: "no-store"
            }
        );
    });

    test("displays a warning five minutes before expiration", async () => {
        originalFetch.mockResolvedValue({
            ok: true,
            status: 200,
            json: async () => ({
                absoluteExpiresAt: Date.now() + 600000
            })
        });

        await window.SkillSwapSession.checkSession();
        jest.advanceTimersByTime(300000);

        expect(document.getElementById("session-warning"))
            .not.toBeNull();
    });

    test("allows the warning to be dismissed", async () => {
        originalFetch.mockResolvedValue({
            ok: true,
            status: 200,
            json: async () => ({
                absoluteExpiresAt: Date.now() + 240000
            })
        });

        await window.SkillSwapSession.checkSession();
        jest.advanceTimersByTime(1);

        document.querySelector("#session-warning button").click();

        expect(document.getElementById("session-warning"))
            .toBeNull();
    });

    test("handles an unavailable session endpoint", async () => {
        originalFetch.mockResolvedValue({
            ok: false,
            status: 404
        });

        await expect(
            window.SkillSwapSession.checkSession()
        ).resolves.toBeUndefined();

        expect(document.getElementById("session-warning"))
            .toBeNull();
    });
});
