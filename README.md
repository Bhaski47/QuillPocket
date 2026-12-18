<div align="center">
  <a href="https://quillpocket.vercel.app/">
    <img src="frontend/public/favicon.svg" alt="QuillPocket logo" width="64" height="64">
  </a>
  <h1>QuillPocket</h1>
  <p>A personal workspace for notes, tasks, and calendar planning.</p>
  <p>
    <a href="https://quillpocket.vercel.app/"><strong>Try the live demo</strong></a>
    · <a href="#features">Features</a>
    · <a href="#run-it-locally">Local setup</a>
    · <a href="#deployment">Deployment</a>
    · <a href="#contributing">Contributing</a>
  </p>
</div>

[![The QuillPocket homepage showing an interactive workspace with sample notes](docs/quillpocket-preview.jpg)](https://quillpocket.vercel.app/)

Try the interactive preview on the homepage. Sign up to save your own notes and tasks.

## Features

| Feature | What you can do |
| --- | --- |
| **Notes** | Write with headings and checklists. Search, tag, and pin notes, or move them to Archive or Trash. |
| **Tasks** | Set start and end times, group tasks by tag, and check them off as you finish. |
| **Calendar** | See scheduled tasks in day, week, month, or agenda view. |
| **Personal settings** | Choose light or dark mode, set your startup page, and install QuillPocket from a supported browser. |

Your workspace is private. You can choose to publish a profile with summary statistics.

## Project structure

| Directory | Role | Stack |
| --- | --- | --- |
| [`frontend/`](frontend/) | Web interface and same-origin API proxy | Next.js, React, TypeScript, Tailwind CSS |
| [`backend/`](backend/) | Accounts, notes, tasks, and calendar API | Java 21, Spring Boot |
| Database | Account and workspace storage | MySQL 8 in production, H2 for standalone development |

## Run it locally

**Requirements** · Java 21, Node.js 20.9 or newer, npm, and Git. The standalone backend includes an embedded database.

### 1. Start the backend

```bash
git clone https://github.com/Bhaski47/QuillPocket.git
cd QuillPocket/backend
./mvnw -Plocal package -DskipTests
java -jar target/backend-0.0.1-SNAPSHOT.jar
```

Leave the backend running at `http://127.0.0.1:8080`. On first launch it generates a signing key at `~/.notequick-local/jwt.key`.

### 2. Start the frontend

In a second terminal, open the repository’s `frontend/` directory. Create `.env.local` there and set `JWT_SECRET` to the value from the local key file. Keep the key out of Git.

```dotenv
NEXT_PUBLIC_API_URL=http://127.0.0.1:8080
JWT_SECRET=your_local_signing_key
```

```bash
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000/) and create a local account. Password reset email requires a mail server and is disabled in the standalone backend.

## Deployment

<details>
<summary>Configure MySQL and Vercel</summary>

For a MySQL-backed setup, create the database and give the application user access. Copy [the backend environment example](backend/.env.example) to `backend/.env` and [the Spring configuration example](backend/src/main/resources/application.properties.example) to `backend/src/main/resources/application.properties`. Fill in the database credentials and run `./mvnw spring-boot:run` from `backend/`. For an empty development schema, use `SPRING_JPA_HIBERNATE_DDL_AUTO=update` for initialization, then switch back to `validate`.

Use separate Vercel projects rooted at `frontend/` and `backend/`. The backend uses the [Dockerfile](backend/Dockerfile) and listens on port `8080`.

| Project | Setting | Production value |
| --- | --- | --- |
| Frontend | `NEXT_PUBLIC_SITE_URL` | `https://quillpocket.vercel.app` |
| Frontend | `NEXT_PUBLIC_API_URL` | `https://quillpocket-backend.vercel.app` |
| Backend | `APP_CORS_ORIGINS` | `https://quillpocket.vercel.app`, plus any other trusted frontend origins |
| Both | `JWT_SECRET` | The same Base64-encoded private signing key, at least 32 bytes before encoding |

Configure the backend database and mail credentials on the deployment host. See the [backend deployment guide](backend/NOTES-DEPLOYMENT.md) before upgrading an existing database.

</details>

## Contributing

Use [GitHub Issues](https://github.com/Bhaski47/QuillPocket/issues) to report a bug or suggest a feature. In your pull request, describe the change and the checks you ran.

| Check | Directory | Command |
| --- | --- | --- |
| Frontend lint | `frontend/` | `npm run lint` |
| Frontend production build | `frontend/` | `npm run build` |
| Backend tests | `backend/` | `./mvnw test` |
| Browser tests | `frontend/` | `npm run test:e2e` |

Run backend tests against an isolated MySQL 8 database. Start the app before running browser tests. Set `QUILLPOCKET_TEST_URL` for a different local URL and enable `QUILLPOCKET_DISPOSABLE_DB=1` only for a disposable test database.
