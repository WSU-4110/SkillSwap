# Sprint 3 backend class diagram — Fatima Khiari

The upper-level components are Express modules. The domain classes represent records in MySQL and the login session. Dotted arrows show which records a module reads or changes. Solid lines show relationships between records.

```mermaid
classDiagram
    direction TB
    class Meetings["meetings.js"] {
        <<router>>
        POST /api/meetings
        GET /api/meetings
        PATCH /api/meetings/:id
        PATCH /api/meetings/:id/cancel
        PATCH /api/meetings/:id/complete
    }
    class Reports["user-reports.js"] {
        <<router>>
        POST /api/reports
    }
    class Admin["admin.js"] {
        <<router>>
        GET /api/admin/users
        GET /api/admin/reports
        GET /api/admin/stats
        PATCH /api/admin/reports/:id
        PATCH /api/admin/users/:id
    }
    class Access["check-session.js"] {
        <<middleware>>
        checkSession(req, res, next)
    }
    class User {
        id
        is_admin
        is_suspended
        session_version
    }
    class Session {
        userId
        startedAt
        version
    }
    class SwapRequest {
        sender_id
        recipient_id
        status
    }
    class Meeting {
        swap_request_id
        starts_at
        details
        status
    }
    class UserReport {
        reporter_id
        reported_user_id
        reason
        status
    }

    Meetings ..> SwapRequest : checks accepted swap and participants
    Meetings ..> Meeting : schedules and updates
    Reports ..> UserReport : files
    Admin ..> UserReport : lists and resolves
    Admin ..> User : checks admin role and manages suspension
    Access ..> Session : checks lifetime
    Access ..> User : checks suspension and session version
    User "1" -- "0..*" Session : signed-in sessions
    SwapRequest "1" -- "0..*" Meeting : scheduled meetings
    User "1" -- "0..*" UserReport : filed by
    User "1" -- "0..*" UserReport : reported user
```

A participant can schedule a meeting after the swap is accepted. Either participant can cancel a scheduled meeting or mark it complete once its start time has passed.

A student can report another student. An active administrator can resolve the report and separately suspend or reactivate the account. Changing the suspension flag increments the account’s session version. On the next API request, the session middleware compares versions, so reactivation still requires a fresh login.

Implementation PRs: [scheduling #85](https://github.com/WSU-4110/SkillSwap/pull/85), [reporting #86](https://github.com/WSU-4110/SkillSwap/pull/86), [administration #87](https://github.com/WSU-4110/SkillSwap/pull/87), and [sessions #88](https://github.com/WSU-4110/SkillSwap/pull/88).
