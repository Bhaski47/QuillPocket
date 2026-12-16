-- MySQL 8, once, after notes.sql and note-settings.sql. Stop writers first.
ALTER TABLE notes
    ADD COLUMN html MEDIUMTEXT NULL,
    ADD COLUMN color VARCHAR(16) NULL,
    ADD COLUMN collection VARCHAR(12) NOT NULL DEFAULT 'ACTIVE',
    ADD COLUMN created_at DATETIME(6) NULL,
    ADD COLUMN tag_index VARCHAR(2048) NULL,
    ADD INDEX idx_notes_collection (user_id, collection, pinned, updated_at, note_id),
    ADD INDEX idx_notes_created (user_id, collection, pinned, created_at, note_id);

-- Original creation times were not recorded. Keep the last known edit time.
SET SESSION group_concat_max_len = 8192;
UPDATE notes n SET created_at = updated_at, tag_index = (
    SELECT GROUP_CONCAT(DISTINCT LOWER(TRIM(REGEXP_REPLACE(t.label, '[[:space:]]+', ' '))) SEPARATOR '\n')
    FROM JSON_TABLE(COALESCE(n.tags, JSON_ARRAY()), '$[*]' COLUMNS(label VARCHAR(128) PATH '$')) t
) WHERE created_at IS NULL;
