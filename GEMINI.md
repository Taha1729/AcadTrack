# GEMINI.md — Academic Tracker

## 1. Project purpose

Build a small, practical, single-user academic tracker for personal use. The application is intended to be deployed online and accessed through a browser.

The product should help the user:
- Organize semesters and courses.
- Record attendance for individual classes.
- Record marks for individual assessments.
- Keep a structured, editable syllabus for each course.
- Keep a simple list of recommended books and other course resources.
- View course-wise attendance from the active-semester dashboard.
- Use Google Gemini to extract a structured syllabus from a PDF.

This is deliberately a small personal application, not a SaaS product or a university management system.

## 2. Confirmed product requirements

Treat the following as the agreed scope. Do not silently expand it.

### 2.1 Semesters
- The user creates semesters manually.
- A semester has a name and start/end dates.
- The user can designate one semester as active.
- A semester contains its own courses and related academic records.
- Historical semesters and their records remain accessible.
- Do not generate semesters automatically or assume a fixed university calendar.
- Ensure that at most one semester is active at a time.

### 2.2 Courses
- The user can create, view, edit and delete courses within a semester.
- Store only useful course details, such as course name and optional course code/credits.
- Each course has its own detail page.
- Do not add instructor management, timetables, class scheduling or other unrequested course administration features.

### 2.3 Attendance
- Attendance is recorded per individual class, not as manually entered aggregate totals.
- Each record belongs to a course and includes a class date and an attended/absent status.
- The user can edit or delete an attendance record to correct mistakes.
- Calculate total classes, classes attended and attendance percentage from the individual records.
- Show attendance course-by-course on the dashboard. Do not calculate or display an overall semester-wide attendance percentage.
- On a course page, show attendance history and the dates on which the user was absent.
- Multiple classes may occur on the same date; do not assume date alone uniquely identifies a class.
- Do not add timetable generation, attendance reminders, geolocation, QR attendance or predictive attendance features.

### 2.4 Assessments and marks
- The user can add assessments to a course with a name and type (for example quiz, assignment, midsem or endsem).
- Upcoming assessments have no date field. The user's university does not generally announce fixed dates in advance.
- When an assessment is created, it appears under Upcoming.
- When marks are entered, it automatically appears under Completed.
- Completed assessments store marks obtained and maximum marks, and display the calculated percentage.
- Do not maintain separate manually synchronized upcoming/completed lists. Derive the category from whether marks have been entered.
- Do not add deadlines, reminders, notifications, grade prediction, GPA prediction or complex weighted grading.
- Do not show academic-performance summaries on the main dashboard. Detailed marks belong on the individual course page.

### 2.5 Syllabus and Gemini extraction
- The user can upload a PDF syllabus for a course.
- Use the Google Gemini API to extract only:
  - Course description, if present.
  - Units/modules.
  - Topics within each unit.
  - Subtopics, where present.
- Gemini must not extract or create assessment dates, tasks, deadlines, calendar events or reminders.
- Return structured data (JSON) matching an application-defined schema.
- Validate the model output on the backend before it is returned to the frontend.
- Show extracted content to the user for review before saving it.
- The user can add, edit, delete and reorder units, topics and subtopics manually afterward.
- The original PDF is not retained. Process it temporarily, save only the confirmed structured syllabus data, then discard the uploaded file/bytes.
- Do not add OCR pipelines, DOCX support, image uploads or a persistent document-storage service in this version.
- Keep the Gemini API key on the backend only. Never expose it to frontend code or browser responses.
- Make the Gemini model configurable through an environment variable rather than scattering a model identifier through the code.

### 2.6 Course resources / material references
- This is a simple reference list, not a file repository.
- The user can add, edit and delete resource entries for a course.
- Each entry can contain:
  - Title (required).
  - Resource type (for example book, website, reference or other).
  - Author/creator (optional).
  - URL (optional).
  - Short description (optional).
- Do not implement uploads for lecture notes, PDFs, presentations or other study material.

### 2.7 Dashboard
The dashboard should focus on the active semester and show:
- Active semester name and course list.
- Course-wise attendance percentages and useful attendance counts.
- Quick navigation to each course.

Do not show:
- Overall attendance percentage.
- Overall or aggregate academic performance.
- GPA or grade predictions.
- Deadline/task widgets.

### 2.8 Single-user access
- This is a single-user application.
- There is no authentication, registration, user profile system, roles or permissions.
- Do not add login or Google Sign-In.
- The user understands that anyone who discovers the public deployment URL may be able to access the data. Do not misrepresent the app as private or secure against public access.
- Do not introduce authentication as a “helpful” feature without asking the user first.

## 3. Confirmed technology and deployment direction

- Frontend: React.
- Frontend build tooling: Vite is the preferred lightweight default.
- Backend: Node.js with Express.
- API style: REST.
- Database: PostgreSQL.
- AI integration: Google Gemini API, accessed only from the backend.
- Frontend hosting: Vercel.
- Backend hosting: Render.
- Database hosting: Render PostgreSQL.
- Operating system/development environment: Windows and VS Code.
- AI coding agent: Google Antigravity VS Code extension.

### Decisions still requiring a proposal/approval
- ORM/database access layer has not yet been finalized. Prisma is a reasonable candidate, but present the recommendation and rationale and obtain user approval before installing it.
- The exact dependency list has not been approved. Present the minimal required dependencies and explain any optional ones before installing.
- Keep styling lightweight. Prefer ordinary CSS or CSS modules unless there is a clear reason to recommend a UI framework.
- A charting library is not automatically necessary; course-wise attendance can initially be shown with simple progress indicators.

Do not treat a proposed technology as approved merely because it appears in an example or recommendation.

## 4. Architecture principles

- Keep a straightforward frontend/backend/database architecture.
- The React frontend communicates with the Express backend through REST endpoints.
- The backend owns validation, business rules, database access and Gemini API calls.
- PostgreSQL is the source of truth for persistent application data.
- Use relational constraints and foreign keys to preserve data integrity.
- Keep business logic out of route handlers where a small service layer would make the code clearer.
- Avoid unnecessary abstraction. Do not create layers, factories, generic repositories or design patterns without a concrete benefit.
- Use clear, consistent naming and small, understandable modules.
- Store dates consistently and display them in the user's local timezone where relevant.
- Recalculate attendance and assessment-derived values from persisted records rather than storing redundant totals unless there is a demonstrated reason.

### Suggested relational entities
The final schema should be proposed for review before implementation. Likely entities include:
- Semester
- Course
- AttendanceRecord
- Assessment
- SyllabusUnit
- SyllabusTopic
- SyllabusSubtopic (only if a separate table is clearer than a simpler representation)
- CourseResource

Keep the schema normalized and avoid a generic JSON blob for the entire course. JSON may be appropriate for transient Gemini output, but the saved syllabus should remain editable and queryable relational data.

## 5. Approval and autonomy rules

Work semi-autonomously. Inspect the workspace, implement approved work, run tests, diagnose failures and make ordinary non-destructive fixes without asking for approval at every step.

You MUST stop and obtain explicit user approval before:
1. Making a major architectural decision not already confirmed.
2. Installing new dependencies or changing dependency versions.
3. Deleting, overwriting or replacing existing files.
4. Running destructive terminal commands or broad cleanup operations.
5. Running potentially destructive database migrations, dropping tables/data or resetting a database.
6. Creating Git commits.
7. Pushing to GitHub or changing remote repository state.

Before dependency installation, show the proposed package names, purpose and whether each is required or optional. Wait for approval.

Before a migration that could destroy or rewrite data, explain the impact and wait. Safe additive migrations still require a review of the proposed schema/migration; ask before applying if there is any risk to existing data.

Do not commit or push automatically, even if tests pass.

## 6. Git and GitHub workflow

- A local Git repository is already initialized in the project directory.
- A GitHub remote has not yet been connected.
- The user intends to create a private GitHub repository.
- Do not assume a remote URL or invent one.
- Do not commit or push without explicit approval.
- Before the first push, confirm the private repository exists and verify the remote URL with the user.
- Keep `.env`, API keys, database credentials, uploaded files and other secrets out of Git.
- Create and maintain a useful `.gitignore`.
- Recommend logical checkpoint commits, but let the user approve and execute each commit/push.

## 7. Security and operational constraints

Although the application has no authentication, do not expose secrets:
- Gemini API key and database connection string must be backend environment variables.
- Never place secrets in Vite-exposed variables (for example, variables prefixed with `VITE_`).
- Configure CORS to allow the deployed frontend origin and local development origin.
- Validate all incoming request bodies and route parameters.
- Apply reasonable PDF MIME/type and file-size limits. Do not trust a filename extension alone.
- Use temporary/in-memory upload handling where practical; do not persist uploaded PDFs.
- Do not log API keys, database URLs, full uploaded PDF contents or other secrets.
- Use parameterized database access through the selected ORM/query layer.
- Consider basic request throttling for the public Gemini extraction endpoint to reduce accidental or abusive API consumption, but propose any added dependency first.
- Explain clearly that without authentication, application data and write operations are publicly reachable unless some other access restriction is explicitly designed and approved.

## 8. Testing expectations

Test the core business rules, not just whether the server starts.

At minimum verify:
- A semester can be created and selected as active.
- Activating a semester does not leave two active semesters.
- Courses belong to the correct semester.
- Attendance totals and percentages are correct.
- Editing/deleting attendance updates the derived totals.
- Multiple class records on one date are supported.
- Upcoming assessments become completed when marks are entered.
- Marks cannot be negative or exceed maximum marks.
- Syllabus extraction output is validated and malformed model output is handled gracefully.
- Extracted syllabus can be edited and persisted.
- Course resources can be created, edited and deleted.
- The dashboard shows course-wise attendance only.
- Frontend and backend integrate correctly.
- Secrets are not present in frontend build output or committed files.

Use sensible tests and manual verification appropriate to a one-day personal project. Do not build a large testing infrastructure.

## 9. Development workflow

The user wants a milestone-based build, not a one-shot implementation.

### Before coding
1. Inspect the current workspace and Git status.
2. Read this file and `DEVELOPMENT_PROGRESS.md`.
3. Confirm the workspace is empty or report any unexpected files.
4. Propose the folder structure and minimal dependency list.
5. Propose the relational schema and API boundaries.
6. Identify unresolved decisions and obtain approval for architectural choices/dependency installation.
7. Do not start implementing the full application before this review.

### Milestones
1. **Foundation:** project structure, Vite/React and Express skeleton, environment configuration, health endpoint.
2. **Database:** approved relational schema, database connection, migrations and seed/development data if useful.
3. **Core backend:** semesters, courses, attendance, assessments and course resources REST APIs.
4. **Core frontend:** dashboard, semester/course navigation, course detail page and CRUD forms.
5. **Syllabus:** PDF upload, Gemini extraction, structured validation, review UI and editable syllabus persistence.
6. **Integration and quality:** end-to-end workflows, error handling, responsive polish and regression testing.
7. **Deployment:** Vercel, Render service and PostgreSQL configuration, environment variables and production smoke tests.
8. **Handoff:** update progress document, list known limitations and provide run/deploy instructions.

At each milestone:
- State the goal and expected deliverables.
- Implement only that milestone.
- Run relevant tests and report results.
- Summarize changed files and important decisions.
- Update `DEVELOPMENT_PROGRESS.md`.
- Stop for user review at meaningful checkpoints.

## 10. Scope control

The target is approximately one working day, depending on integration and deployment issues. Prioritize a complete, reliable core application over polish or breadth.

Do not add the following unless the user explicitly changes scope:
- Authentication or multiple users.
- Deadline dates, reminders, notifications or calendar integration.
- Timetable or class scheduling.
- File storage for course notes/material.
- DOCX/image syllabus ingestion or OCR.
- AI chat, study plans, quiz generation or automatic assessment creation.
- GPA prediction, weighted grading engines or complex analytics.
- Mobile apps, microservices, Docker orchestration, Redis or Kubernetes.
- Unrequested third-party integrations.

When a request is ambiguous, ask one concise, essential question rather than inventing behavior. Do not repeatedly ask about requirements already confirmed in this file.

## 11. Communication style

- Be concise, practical and transparent.
- Distinguish confirmed decisions from recommendations and unresolved decisions.
- Explain important trade-offs in plain language.
- Do not claim a feature is complete until it has been implemented and tested.
- Report test failures honestly.
- Never claim deployment, Git commits or pushes succeeded without verifying the result.
