SkillSwap backend: Node.js and Express API.

## Sprint 3 scheduling and moderation

Apply `database/add-meetings.sql` after the swap requests migration. Apply
`database/add-user-reports.sql` and then the one-time `database/add-admin-management.sql`
before starting this version. Existing accounts default to active students. A database
administrator can grant access to a designated administrator by setting that account's
`users.is_admin` to 1. The public registration endpoint always creates a student.

Use the login cookie on all routes below.

| Method and path | Request or result |
| --- | --- |
| POST /api/meetings | Send `swapRequestId`, future UTC `startsAt` (e.g. `2030-06-01T14:30:00Z`), and optional `details`. Either participant in an accepted swap can schedule. Returns `meetingId`. |
| GET /api/meetings | Returns `meetings` for the signed-in participant, ordered by start time. |
| PATCH /api/meetings/:id | Send replacement `startsAt` and `details` for a scheduled meeting. |
| PATCH /api/meetings/:id/cancel or /complete | Cancel a scheduled meeting or mark it complete after its start time. |
| POST /api/reports | Send numeric `reportedUserId` and a nonempty `reason` up to 500 characters. Returns `reportId`. |
| GET /api/admin/users, /api/admin/reports, /api/admin/stats | Administrator-only user list, report queue, and counts. |
| PATCH /api/admin/reports/:id | Send `{"status":"resolved"}`. |
| PATCH /api/admin/users/:id | Send `{"suspended":true}` or `false` for a student. Suspension invalidates prior sessions. |
| GET /api/session | Returns `userId` and `absoluteExpiresAt` (Unix milliseconds). Sessions expire after one idle hour or eight hours from sign-in. |
| POST /api/logout | Destroys the server session and clears the cookie. |

Run `npm run test:sprint3` in `backend` with Node 24 and a local MySQL test account
that can create and drop a test database. Configure `TEST_MYSQL_USER`,
`TEST_MYSQL_PASSWORD`, and optionally `TEST_MYSQL_PORT`. The suite creates its own
randomly named schema and removes it after the run. The CI workflow runs these HTTP
tests against MySQL 8.4 and also runs the existing request unit tests.
