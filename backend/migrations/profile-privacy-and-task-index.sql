-- For existing MySQL 8 installations without Hibernate schema updates.
-- Apply once, before starting the updated application.
ALTER TABLE users ADD COLUMN share_profile BOOLEAN NOT NULL DEFAULT FALSE;
CREATE INDEX idx_todos_user_status_from ON todos (user_id, status, from_date);
