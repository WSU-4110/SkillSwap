const {
    normalizeStats,
    fetchStats
} = require("../js/admin-dashboard.js");

afterEach(() => {
    jest.restoreAllMocks();
    delete global.fetch;
});

test("accepts valid dashboard statistics", () => {
    const data = {
        totalUsers: 20,
        suspendedUsers: 2,
        openReports: 3
    };

    expect(normalizeStats(data)).toEqual(data);
});

test("converts numeric strings to numbers", () => {
    expect(normalizeStats({
        totalUsers: "20",
        suspendedUsers: "2",
        openReports: "3"
    })).toEqual({
        totalUsers: 20,
        suspendedUsers: 2,
        openReports: 3
    });
});

test("rejects negative statistics", () => {
    expect(() => normalizeStats({
        totalUsers: -1,
        suspendedUsers: 0,
        openReports: 0
    })).toThrow("Invalid dashboard statistics.");
});

test("rejects incomplete statistics", () => {
    expect(() => normalizeStats({
        totalUsers: 20
    })).toThrow("Invalid dashboard statistics.");
});

test("loads statistics using session credentials", async () => {
    const data = {
        totalUsers: 20,
        suspendedUsers: 2,
        openReports: 3
    };

    global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => data
    });

    await expect(fetchStats()).resolves.toEqual(data);

    expect(global.fetch).toHaveBeenCalledWith(
        "http://localhost:3000/api/admin/stats",
        {
            credentials: "include",
            cache: "no-store"
        }
    );
});

test("handles unauthorized access", async () => {
    global.fetch = jest.fn().mockResolvedValue({
        ok: false,
        status: 401
    });

    await expect(fetchStats())
        .rejects.toThrow("Please log in again.");
});

test("handles non-admin access", async () => {
    global.fetch = jest.fn().mockResolvedValue({
        ok: false,
        status: 403
    });

    await expect(fetchStats())
        .rejects.toThrow("Administrator access required.");
});

test("handles a failed dashboard request", async () => {
    global.fetch = jest.fn().mockResolvedValue({
        ok: false,
        status: 500
    });

    await expect(fetchStats())
        .rejects.toThrow("Could not load dashboard statistics.");
});
