-- Run once in the QuillPocket MySQL 8 database before deploying the backend.
CREATE TABLE IF NOT EXISTS notes (
    note_id VARCHAR(36) NOT NULL PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL,
    title VARCHAR(255) NOT NULL,
    body MEDIUMTEXT NOT NULL,
    pinned BOOLEAN NOT NULL DEFAULT FALSE,
    updated_at DATETIME(6) NOT NULL,
    revision BIGINT NOT NULL,
    INDEX idx_notes_owner_order (user_id, pinned, updated_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
