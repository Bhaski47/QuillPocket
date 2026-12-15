-- Run once after notes.sql on the NoteQuick MySQL 8 database.
ALTER TABLE notes ADD COLUMN tags JSON NULL;
ALTER TABLE users ADD COLUMN note_autosave BOOLEAN NOT NULL DEFAULT FALSE;
