const { validateReport, submitReport } = require("../js/report-user.js");

afterEach(() => {
    jest.restoreAllMocks();
    delete global.fetch;
});

test("accepts a valid report", () => {
    expect(validateReport(2, 1, "Inappropriate behavior")).toBe("");
});

test("rejects an invalid student ID", () => {
    expect(validateReport(0, 1, "Spam"))
        .toBe("Invalid student profile.");
});

test("prevents users from reporting themselves", () => {
    expect(validateReport(1, 1, "Spam"))
        .toBe("You cannot report your own profile.");
});

test("rejects an empty report reason", () => {
    expect(validateReport(2, 1, "   "))
        .toBe("Please enter a reason between 1 and 500 characters.");
});

test("rejects reasons exceeding 500 characters", () => {
    expect(validateReport(2, 1, "a".repeat(501)))
        .toBe("Please enter a reason between 1 and 500 characters.");
});

test("accepts a reason containing exactly 500 characters", () => {
    expect(validateReport(2, 1, "a".repeat(500))).toBe("");
});

test("submits a valid report to the backend", async () => {
    global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        status: 201
    });

    expect(await submitReport(2, " Spam ")).toBe(true);

    expect(global.fetch).toHaveBeenCalledWith(
        "http://localhost:3000/api/reports",
        {
            method: "POST",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                reportedUserId: 2,
                reason: "Spam"
            })
        }
    );
});

test("handles a failed report submission", async () => {
    global.fetch = jest.fn().mockResolvedValue({
        ok: false,
        status: 400,
        json: async () => ({ message: "Invalid report." })
    });

    await expect(submitReport(2, "Spam"))
        .rejects.toThrow("Invalid report.");
});