const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const source = fs.readFileSync(
    path.join(__dirname, "../js/browse.js"),
    "utf8"
);

async function rankUsers(users, rankings) {
    const context = vm.createContext({
        console,
        fetch: async () => ({
            ok: true,
            json: async () => ({ rankings })
        })
    });

    const functions = source.slice(
        0,
        source.indexOf("async function loadStudents(")
    );

    vm.runInContext(functions, context);

    const result = await context.rankSuggestedUsers(users);

    return Array.from(result, user => user.id);
}

test("Students with more matching skills appear first", async () => {
    const users = [
        { id: 1, name: "Alice", matchingSkills: ["Math"] },
        { id: 2, name: "Sarah", matchingSkills: ["Math", "Physics"] }
    ];

    const rankings = [
        { id: 1, averageRating: 5, totalReviews: 3 },
        { id: 2, averageRating: 4, totalReviews: 2 }
    ];

    assert.deepEqual(await rankUsers(users, rankings), [2, 1]);
});

test("Higher ratings break matching skill ties", async () => {
    const users = [
        { id: 1, name: "Alice", matchingSkills: ["Math"] },
        { id: 2, name: "Sarah", matchingSkills: ["Math"] }
    ];

    const rankings = [
        { id: 1, averageRating: 3, totalReviews: 5 },
        { id: 2, averageRating: 5, totalReviews: 2 }
    ];

    assert.deepEqual(await rankUsers(users, rankings), [2, 1]);
});

test("Higher review counts break rating ties", async () => {
    const users = [
        { id: 1, name: "Alice", matchingSkills: ["Math"] },
        { id: 2, name: "Sarah", matchingSkills: ["Math"] }
    ];

    const rankings = [
        { id: 1, averageRating: 5, totalReviews: 2 },
        { id: 2, averageRating: 5, totalReviews: 8 }
    ];

    assert.deepEqual(await rankUsers(users, rankings), [2, 1]);
});

test("Duplicate matching skills are counted only once", async () => {
    const users = [
        { id: 1, name: "Alice", matchingSkills: ["Math", "Math", "Math"] },
        { id: 2, name: "Sarah", matchingSkills: ["Math", "Physics"] }
    ];

    assert.deepEqual(await rankUsers(users, []), [2, 1]);
});

test("Invalid ratings are ignored", async () => {
    const users = [
        { id: 1, name: "Alice", matchingSkills: ["Math"] },
        { id: 2, name: "Sarah", matchingSkills: ["Math"] }
    ];

    const rankings = [
        { id: 1, averageRating: 10, totalReviews: 3 },
        { id: 2, averageRating: 4, totalReviews: 2 }
    ];

    assert.deepEqual(await rankUsers(users, rankings), [2, 1]);
});

test("Invalid review counts are ignored", async () => {
    const users = [
        { id: 1, name: "Alice", matchingSkills: ["Math"] },
        { id: 2, name: "Sarah", matchingSkills: ["Math"] }
    ];

    const rankings = [
        { id: 1, averageRating: 5, totalReviews: -3 },
        { id: 2, averageRating: 4, totalReviews: 2 }
    ];

    assert.deepEqual(await rankUsers(users, rankings), [2, 1]);
});

test("Invalid student IDs are ignored", async () => {
    const users = [
        { id: 1, name: "Alice", matchingSkills: ["Math"] },
        { id: 2, name: "Sarah", matchingSkills: ["Math"] }
    ];

    const rankings = [
        { id: -1, averageRating: 5, totalReviews: 3 },
        { id: 2, averageRating: 4, totalReviews: 2 }
    ];

    assert.deepEqual(await rankUsers(users, rankings), [2, 1]);
});

test("Recommendations still work when the ranking API fails", async () => {
    const context = vm.createContext({
        console,
        fetch: async () => ({ ok: false, status: 500 })
    });

    const functions = source.slice(
        0,
        source.indexOf("async function loadStudents(")
    );

    vm.runInContext(functions, context);

    const users = [
        { id: 1, name: "Alice", matchingSkills: ["Math"] },
        { id: 2, name: "Sarah", matchingSkills: ["Math", "Physics"] }
    ];

    const result = await context.rankSuggestedUsers(users);

    assert.deepEqual(Array.from(result, user => user.id), [2, 1]);
    assert.ok(result.every(user => user.rankingUnavailable === true));
});