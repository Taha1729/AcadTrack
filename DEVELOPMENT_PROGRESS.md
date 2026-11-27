# DEVELOPMENT_PROGRESS.md — Academic Tracker

> Living project record. Update this file at the end of every milestone and whenever an approved technical decision changes.

## 1. Project summary

A small, single-user academic tracker for personal use. It will be deployed online and accessed through a browser.

The application manages semesters, courses, individual attendance records, assessment marks, editable syllabi and course resource references. Google Gemini extracts structured syllabus content from PDF uploads.

**Primary goal:** deliver a functional, integrated and tested application with a deliberately limited scope, targeting approximately one working day of development.

## 2. Current project/environment state

| Item | Current state |
|---|---|
| OS | Windows |
| IDE | Visual Studio Code |
| AI coding agent | Google Antigravity VS Code extension |
| AI subscription | Google Gemini premium subscription |
| Project directory | `C:\Users\tahah\OneDrive\C++ Taha\Project2_Folder` |
| Local Git repository | Already initialized |
| GitHub repository/remote | Not yet created/connected |
| Workspace at kickoff | Only `GEMINI.md` and `DEVELOPMENT_PROGRESS.md`; both untracked |
| Application files at kickoff | None |
| `GEMINI.md` | Prepared |
| This progress file | Prepared |

Before implementation, Antigravity must inspect the live workspace and Git status again. Do not assume the workspace remains unchanged.

## 3. Confirmed requirements

### Semesters and courses
- Manually create semesters with a name and start/end dates.
- Designate one semester as active.
- Keep historical semesters and their records accessible.
- Add multiple courses to a semester.
- Each course has its own detail page.

### Attendance
- Record each individual class as attended or absent.
- Store the class date.
- Permit multiple classes on the same date.
- Edit and delete attendance records.
- Calculate total classes, attended classes and attendance percentage.
- Dashboard shows attendance course-by-course.
- Course page shows absence dates/history.
- No overall attendance percentage.

### Assessments
- Add an assessment with name and type.
- Do not require or store assessment dates.
- New assessments appear under Upcoming.
- Once marks are entered, the assessment automatically appears under Completed.
- Store marks obtained and maximum marks; calculate percentage.
- No deadlines, reminders, GPA prediction or complex grading.
- No academic performance summary on the main dashboard.

### Syllabus
- Upload PDF only.
- Gemini extracts course description (if present), units/modules, topics and subtopics.
- Do not extract/create assessment dates, tasks or deadlines.
- User reviews extracted information before saving.
- User can add, edit, delete and reorder syllabus content.
- Do not retain the original PDF after extraction.
- Do not add DOCX, image uploads or OCR.

### Course resources
- A structured list of recommended books/resources, not uploaded files.
- Fields: title, resource type, optional author/creator, optional URL and optional description.
- Add, edit and delete resources.

### Dashboard and course page
Dashboard:
- Active semester and course list.
- Course-wise attendance percentages/counts.
- Quick navigation to course pages.
- No overall attendance or academic-performance summary.

Each course page:
- Syllabus description, units, topics and subtopics.
- Recommended books/resources.
- Marks for completed assessments.
- Upcoming assessments without dates.
- Attendance history and absence dates.

### User/access model
- Single-user application.
- No authentication, registration, user accounts, roles or permissions.
- Public URL access is an accepted trade-off; anyone who discovers the URL may be able to access the data and APIs.

## 4. Confirmed technology/deployment direction

| Layer | Confirmed direction |
|---|---|
| Frontend | React |
| Frontend tooling | Vite preferred |
| Backend | Node.js + Express |
| API | REST |
| Database | PostgreSQL |
| AI | Google Gemini API, backend only |
| Frontend hosting | Vercel |
| Backend hosting | Render |
| Database hosting | Render PostgreSQL |

### Approved implementation choices
- Prisma with the PostgreSQL driver adapter for schema and data access.
- npm workspaces: `client/` for the Vite app and `server/` for Express.
- Plain CSS and browser `fetch`; no UI framework or charting library.
- Node's built-in test runner; no separate test framework.
- A small per-process rate limit on syllabus extraction.

## 5. Likely relational data model

The user approved this normalized design direction before dependency installation. The additive initial migration has been prepared but not applied.

| Entity | Purpose / likely fields |
|---|---|
| Semester | Name, start date, end date, active flag |
| Course | Semester relationship, name, optional code and credits |
| AttendanceRecord | Course relationship, class date, attended/absent status; allow multiple records per date |
| Assessment | Course relationship, name, type, nullable marks obtained and maximum marks |
| CourseSyllabus | One per course; optional course description |
| SyllabusUnit | Syllabus relationship, title and display order |
| SyllabusTopic | Unit relationship, title and display order |
| SyllabusSubtopic | Topic relationship, title and display order |
| CourseResource | Course relationship, title, type, optional author, URL and description |

Business rules to preserve:
- At most one semester is active.
- Attendance percentage = attended records / all recorded class records × 100.
- Assessment is Upcoming while marks obtained are absent/null.
- Assessment is Completed once marks are entered. Validate marks against the maximum.
- Do not store redundant aggregate values unless there is a concrete reason.

## 6. Milestone roadmap

Status key: `Not started` · `In progress` · `Blocked` · `Completed`

| Milestone | Deliverables | Status |
|---|---|---|
| 0. Preparation and approval | Workspace inspection, folder structure proposal, schema/API proposal, dependency approval | Completed |
| 1. Foundation | React/Vite and Express skeleton, scripts, environment example, health endpoint | Completed |
| 2. Database | Approved PostgreSQL schema, ORM/client setup, migrations, database connectivity | Completed — configured PostgreSQL reachable; no pending migrations |
| 3. Core backend | REST APIs for semesters, courses, attendance, assessments and resources | In progress — implemented; live read access verified |
| 4. Core frontend | Dashboard, semester/course navigation, course page, CRUD interactions | In progress — built and rendered against mock API |
| 5. Syllabus AI | PDF upload, Gemini extraction, schema validation, review/edit/save workflow | In progress — implemented; live Gemini request pending |
| 6. Integration and testing | Full workflows, edge cases, error states, responsive UI and regression checks | In progress — 17 automated tests pass; live persistence pending |
| 7. Deployment | Render PostgreSQL/backend, Vercel frontend, environment variables, production smoke tests | Not started |
| 8. Handoff | Updated documentation, known limitations, local run and deployment instructions | In progress |

## 7. Approval gates

Antigravity must obtain explicit approval before:
- Major architectural decisions not already confirmed.
- Installing dependencies or changing dependency versions.
- Deleting, replacing or overwriting existing files.
- Destructive terminal operations.
- Potentially destructive database migrations or database resets.
- Git commits.
- GitHub pushes or other remote repository changes.

The user wants semi-autonomous implementation between these approval gates. Do not ask for approval for every ordinary code edit or non-destructive test run.

## 8. GitHub setup status

- Local Git has already been initialized.
- GitHub private repository has not yet been created/connected.
- Repository name and remote URL are not yet known.
- `.gitignore` must exclude `.env`, secrets, dependencies, build output and temporary uploads.
- Do not commit or push until the user explicitly approves.
- Before the first push, confirm the private GitHub repository and remote URL.

## 9. Deployment/security notes

- No authentication is included by explicit user decision.
- The deployed application and its write APIs will be publicly reachable unless a separate access restriction is later approved.
- Keep Gemini API key and database URL in backend environment variables.
- Never expose secrets in frontend/Vite variables.
- Configure CORS for the deployed frontend and local development.
- Validate API input and uploaded PDF type/size.
- Process PDFs temporarily and do not persist the original file.
- Gemini extraction is limited to 10 requests per 15 minutes per server process. Multiple server instances have independent in-memory limits.
- Render service filesystems may be ephemeral. The application must not rely on local disk for persistent user data. PostgreSQL is the persistent store.
- Confirm current hosting plan limitations, service sleep behavior, database retention/backup characteristics and costs before deployment; do not assume free-tier capabilities.

## 10. Decisions log

| Decision | Status | Notes |
|---|---|---|
| Personal single-user application | Confirmed | No multi-user features |
| No authentication | Confirmed | Public URL/data exposure accepted |
| React frontend | Confirmed | Vite preferred |
| Node.js/Express backend | Confirmed | REST API |
| PostgreSQL | Confirmed | Hosted on Render |
| Vercel frontend / Render backend | Confirmed direction | Verify current deployment requirements |
| Gemini syllabus extraction | Confirmed | PDF only; units/topics/subtopics |
| Do not retain uploaded PDF | Confirmed | Save reviewed structured data only |
| Individual attendance records | Confirmed | Editable and deletable |
| No attendance dates uniqueness | Confirmed requirement | Multiple classes can occur on one day |
| Assessments have no dates | Confirmed | Upcoming until marks are entered |
| Assessment completion | Confirmed | Derived from marks being entered |
| Course resources as references | Confirmed | No file uploads |
| ORM | Approved | Prisma with PostgreSQL adapter; user approved proposal |
| Schema/API direction | Approved | Normalized academic records and editable syllabus tree; REST route outline approved |
| Dependency list | Approved | React/Vite, Express, Prisma/PostgreSQL adapter, Zod, Multer, Gemini SDK, CORS/dotenv; rate limiting recommended |
| Styling | Approved | Ordinary CSS; no charting or UI framework |
| Initial relational schema/migration | Prepared | Partial unique active-semester index and marks/date checks are included in initial SQL migration |

## 11. Current implementation state

- User approved the proposed dependencies and schema/API direction.
- Foundation is complete under `client/` and `server/`, using npm workspaces.
- Prisma client generation and schema validation succeeded. `prisma migrate deploy` connected to the configured PostgreSQL database and reported no pending migrations.
- Backend tests use mocked Prisma operations; 17 tests cover validation, derived values and HTTP routes.
- Vite production build succeeds. Dashboard and course pages were rendered in the browser against a temporary mock API.
- The Express health endpoint, live database-backed semester/dashboard reads, and Vite `/api` proxy all respond successfully. The database currently contains no semesters.
- Frontend is running locally at `http://localhost:5173/`; API is running at `http://localhost:3001/`.
- No Gemini API key is currently configured in the server environment; syllabus extraction will remain unavailable until one is added.
- The frontend production output contains no `GEMINI_API_KEY`, `DATABASE_URL`, or API-key-shaped strings.
- `npm audit` reports three high-severity findings through Prisma's `effect` dependency. The forced downgrade suggested by npm was not applied.
- Node v24.18.1 and npm v11.16.0 are available. PowerShell blocks `npm.ps1`, so commands use `npm.cmd`.
- Existing project documents are preserved; no commits or remote changes have been made.
- Core API and frontend are running locally with PostgreSQL connectivity verified. Real Gemini extraction still needs a backend key. Public deployment has not been performed or configured.
