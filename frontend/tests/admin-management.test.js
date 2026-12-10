const {
    validateId,
    fetchUsers,
    fetchReports,
    updateUser,
    resolveReport
} = require("../js/admin-management.js");

afterEach(() => {
    jest.restoreAllMocks();
    delete global.fetch;
});

test("accepts a valid user ID", () => {
    expect(() => validateId(5)).not.toThrow();
});

test("rejects invalid IDs", () => {
    expect(() => validateId(0)).toThrow("Invalid ID.");
    expect(() => validateId(-1)).toThrow("Invalid ID.");
    expect(() => validateId(1.5)).toThrow("Invalid ID.");
});

test("loads registered users", async () => {
    const users = [
        { id: 1, name: "Student", suspended: false }
    ];

    global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ users })
    });

    await expect(fetchUsers()).resolves.toEqual(users);
});

test("loads submitted reports", async () => {
    const reports = [
        { id: 1, reason: "Spam", status: "open" }
    ];

    global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ reports })
    });

    await expect(fetchReports()).resolves.toEqual(reports);
});

test("suspends a student account", async () => {
    global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        status: 204
    });

    await expect(updateUser(5, true)).resolves.toBeNull();

    expect(global.fetch).toHaveBeenCalledWith(
        "http://localhost:3000/api/admin/users/5",
        expect.objectContaining({
            method: "PATCH",
            credentials: "include",
            body: JSON.stringify({ suspended: true })
        })
    );
});

test("reactivates a student account", async () => {
    global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        status: 204
    });

    await expect(updateUser(5, false)).resolves.toBeNull();

    expect(global.fetch).toHaveBeenCalledWith(
        "http://localhost:3000/api/admin/users/5",
        expect.objectContaining({
            method: "PATCH",
            body: JSON.stringify({ suspended: false })
        })
    );
});

test("resolves an open report", async () => {
    global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        status: 204
    });

    await expect(resolveReport(3)).resolves.toBeNull();

    expect(global.fetch).toHaveBeenCalledWith(
        "http://localhost:3000/api/admin/reports/3",
        expect.objectContaining({
            method: "PATCH",
            body: JSON.stringify({ status: "resolved" })
        })
    );
});

test("rejects invalid suspension settings", async () => {
    await expect(updateUser(5, "true"))
        .rejects.toThrow("Invalid suspension setting.");
});

test("handles unauthorized access", async () => {
    global.fetch = jest.fn().mockResolvedValue({
        ok: false,
        status: 401
    });

    await expect(fetchUsers())
        .rejects.toThrow("Please log in again.");
});

test("handles non-admin access", async () => {
    global.fetch = jest.fn().mockResolvedValue({
        ok: false,
        status: 403
    });

    await expect(fetchReports())
        .rejects.toThrow("Administrator access required.");
});

test("handles failed report updates", async () => {
    global.fetch = jest.fn().mockResolvedValue({
        ok: false,
        status: 404,
        json: async () => ({
            message: "Report not found."
        })
    });

    await expect(resolveReport(5))
        .rejects.toThrow("Report not found.");
});
