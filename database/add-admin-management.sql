USE skillswap;
-- Apply once. Existing students retain access. Only a database administrator
-- can grant admin privileges; registration never accepts a role.
ALTER TABLE users
    ADD COLUMN is_admin BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN is_suspended BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN session_version INT UNSIGNED NOT NULL DEFAULT 0;
