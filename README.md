# Academic Tracker

A single-user React, Express and PostgreSQL academic tracker. It manages semesters, courses, individual attendance records, assessments, editable syllabi and course-resource references. Gemini syllabus extraction runs on the backend.

## Local setup

Requirements: Node.js 24 or newer, npm, and a PostgreSQL database.

1. Install the approved dependencies from the repository root:

   ```powershell
   npm.cmd install
   ```

2. Copy the backend environment example and set your database connection:

   ```powershell
   Copy-Item server\.env.example server\.env
   ```

   Set `DATABASE_URL` to your PostgreSQL connection string. For syllabus PDF extraction, also set `GEMINI_API_KEY` and `GEMINI_MODEL` in `server\.env`. Never put the Gemini key in a client/Vite environment variable.

3. Generate the Prisma client, then review the initial schema in `server\prisma\schema.prisma` and migration in `server\prisma\migrations\20261127000100_initial\migration.sql`. Against a new/empty database, apply the migration:

   ```powershell
   npm.cmd run db:generate --workspace server
   npm.cmd run db:migrate --workspace server
   ```

4. Open two terminals at the repository root:

   ```powershell
   npm.cmd run dev:server
   ```

   ```powershell
   npm.cmd run dev:client
   ```

   Open the Vite URL printed in the client terminal. The client proxies `/api` requests to the local Express server. Leave `VITE_API_BASE_URL` blank for local development.

## Checks

```powershell
npm.cmd test
npm.cmd run build
```

Tests use the Node built-in test runner and mock database operations; run the app against a configured PostgreSQL database to verify real persistence.

## Deployment direction

- **Render:** create a PostgreSQL database and a Node web service from the repository root. Build command: `npm ci --include=dev && npm run db:generate --workspace server`. Start command: `npm run start --workspace server`. Set `DATABASE_URL`, `GEMINI_API_KEY`, `GEMINI_MODEL`, and `FRONTEND_ORIGIN` as Render environment variables.
- **Vercel:** build command: `npm run build`; output directory: `client/dist`. Set `VITE_API_BASE_URL` to the public Render API origin. This URL is public configuration, not a secret.
- Keep the API key and database URL on Render only. Configure CORS with the deployed Vercel origin.

There is deliberately no authentication: anyone who discovers the deployed URL may be able to read or change the data. The syllabus extraction endpoint is rate-limited per server instance.

## Current implementation notes

- The configured local PostgreSQL connection was reached successfully. `prisma migrate deploy` reported no pending migrations; the database currently has no semesters.
- The app was started locally and verified: Vite serves the frontend, the Express health check responds, and the frontend API proxy can read semesters from PostgreSQL.
- Gemini output parsing and PDF request validation have tests. A real Gemini request still requires a backend API key and incurs Google API usage.
- The package audit reported high-severity findings in Prisma's `effect` dependency. The suggested forced Prisma downgrade was not applied.
