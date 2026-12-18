# QuillPocket Notes release

## Build and configuration

Use Java 21. The existing Spring Boot backend and Next.js frontend remain separate processes. Run these commands from `backend/` to reproduce the archives. Run the tests separately against an isolated, migrated MySQL 8 database with test-only mail and JWT settings.

```sh
./mvnw package -DskipTests
cp target/backend-0.0.1-SNAPSHOT.jar target/quillpocket-mysql.jar
./mvnw -Plocal package -DskipTests
cp target/backend-0.0.1-SNAPSHOT.jar target/quillpocket-local.jar
```

No new production environment variables are required. Keep the existing external backend `.env` in the service working directory with restricted file permissions. Preserve DB_URL, DB_USERNAME, DB_PASSWORD, JWT_SECRET, JWT_EXPIRATION, mail settings and APP_CORS_ORIGINS. Keep SPRING_JPA_HIBERNATE_DDL_AUTO=validate and SQL logging off. Use the same Base64 JWT_SECRET on both servers. Never prefix this secret with NEXT_PUBLIC_.

## MySQL 8 upgrade and Raspberry Pi

1. Schedule a maintenance window. Save the existing JAR and frontend release ID. Stop writes and take a complete, restorable snapshot including the notes table. Check free space for index construction and a table rebuild. MySQL DDL implicitly commits.
2. Verify the database name and server before running SQL. The existing schema must already have notes.note_id, user_id, body, title, pinned, revision, updated_at, tags (JSON), and users.note_autosave. The older notes.sql and note-settings.sql are prerequisites for installations missing those features. Never replay them blindly.
3. Record the note count. Apply [notes-upgrade.sql](notes-upgrade.sql) once with the MySQL client against the intended schema. Use a configured login path or an interactive password prompt. Keep the application stopped until the backfill finishes.
4. Check the following query. The total should match the recorded count and both other columns should be zero immediately after migration.

```sql
SELECT COUNT(*) AS total,
       SUM(created_at IS NULL) AS missing_dates,
       SUM(collection <> 'ACTIVE') AS unexpected_state
FROM notes;
```

5. Copy `target/quillpocket-mysql.jar` to a new versioned path on the Pi. Check the checksum and `java -version`. Point the existing service at the new archive, keeping its working directory, non-root user, memory limits and HTTPS reverse proxy. The launch command is `java -jar quillpocket-mysql.jar`. Check startup logs for successful Hibernate validation and verify an unauthenticated Notes request is rejected.
6. Deploy the frontend only after the API is ready. Test a private account, a legacy multiline note, save and reload, tag search, archive, trash and restore before reopening traffic. No scheduled purge runs.

Existing plain-text bodies remain intact. Rich saves keep sanitized HTML and a plain-text version. Old creation dates were never recorded, so the migration uses the original last edit date. The account autosave preference is unchanged. View, sort, spacing, editor size and width are browser-local. Note tags are derived from notes and disappear from a collection's suggestions when unused there.

## Vercel

Use the existing project rooted at `frontend/`. Preserve the HTTPS NEXT_PUBLIC_API_URL without a trailing slash and the server-only JWT_SECRET. The /api proxy needs the same signing key as Spring. Use `npm ci` with the repository's .npmrc, then `npm run build`. Verify a preview against a compatible test backend before promoting the paired release. Do not put database credentials in Vercel client variables.

## Rollback

Stop writes again. Save a second snapshot of the upgraded database before any rollback. If the migration failed after the ALTER, inspect the columns and indexes before retrying. The backfill can run separately for rows with null created_at.

Prefer rolling back the frontend first and keeping the new backend and additive columns. The original GET, PUT and delete routes remain available. Old clients can edit plain text and may remove formatting when changing the body. The old delete request now moves notes to Trash. Keep Notes read-only during a mixed-version rollback if possible.

For a full rollback before accepting new writes, restore the pre-upgrade snapshot to a separate schema, verify counts and sample notes, then switch the previous backend and frontend to that verified schema. After new writes, reconcile those writes from the second snapshot before switching. Keep both snapshots until reconciliation is verified. The old backend does not filter archived or trashed rows and permanently deletes notes. Do not point it at a live upgraded table or drop the added columns as a shortcut.

## Standalone development

Run `java -jar target/quillpocket-local.jar` from a non-production directory. This backend binds to 127.0.0.1 and uses a file-backed H2 database under ~/.notequick-local. Back up that directory with the app stopped before upgrading an existing local instance. The local launcher generates a private jwt.key on first use. Use that value as the local Next server's JWT_SECRET and use http://127.0.0.1:8080 for NEXT_PUBLIC_API_URL. Run the frontend from its own directory with `npm run dev`. Keep local credentials separate from all deployed environments. Local SMTP delivery is disabled. The local archive contains the backend only.
