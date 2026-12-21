# Backend

The backend is a FastAPI application using SQLAlchemy and PostgreSQL. Configure
either `DATABASE_URL` or all five `DB_*` settings in `backend/.env`. Set a
private `JWT_SECRET_KEY` (at least 32 bytes) and a separate
`TPO_REGISTRATION_KEY` (at least 32 bytes); see `.env.example`. The backend
does not fall back to SQLite and fails fast if PostgreSQL or JWT settings are
missing.

## Run locally

From the project root, configure `backend/.env` and install dependencies:

```powershell
python -m venv backend\.venv
backend\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
Set-Location backend
.\.venv\Scripts\python.exe -m app.seed_demo
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Keep PostgreSQL connection settings and secrets in `backend/.env` (never commit
that file), or set them in the process environment. `app.seed_demo` creates
missing active application tables and seeds local demo accounts. The backend
uses port 8000; the local PostgreSQL script uses port 5434.

The interactive API reference is at `/docs`. The React development origins
`http://localhost:5173` and `http://127.0.0.1:5173` are allowed by CORS.

## Migration configurations

The checked-in Alembic revisions target the legacy `backend.models` schema,
not the active `app.models` API. Do not apply that chain to the active
application database. The local `start-local.ps1` script initializes missing
active tables through SQLAlchemy `create_all`; this does not alter existing
tables or replace a reviewed production migration. To upgrade the standalone
Modules 23–25 application, point its configuration at a dedicated database and run
`python -m alembic -c alembic.ini -n legacy_modules_23_to_25 upgrade head`.
The two configurations define different tables with overlapping names, so
each requires its own database or PostgreSQL schema.

## PostgreSQL setup

Install and start PostgreSQL, then create an application role and database
(replace the example password locally; do not commit it):

```sql
CREATE ROLE tpp_user LOGIN PASSWORD 'replace-with-a-local-password';
CREATE DATABASE tpp OWNER tpp_user;
```

Copy `backend/.env.example` to `backend/.env`, set `DATABASE_URL` to
`postgresql+psycopg://tpp_user:<password>@localhost:5434/tpp`, and replace the
JWT and TPO-registration placeholders with independently generated secrets.
SMTP settings are optional for local use; verification and recovery emails
will not be delivered until they are configured. For a fresh local database,
run `backend\start-local.ps1` to initialize the active schema and demo data.
For an existing database, confirm the connection target, take a backup, and
review all pending migration operations before changing the schema. Never use
`stamp`, drop, or recreate an existing database to resolve schema drift.

## Authentication and permissions

- `POST /api/auth/login` accepts the existing JSON credentials and returns a
  short-lived OAuth2 bearer access token and public user profile.
- `POST /api/auth/token` supports OAuth2 password-form clients.
- `GET /api/auth/me` returns the authenticated user.
- TPO signup requires the secret `TPO_REGISTRATION_KEY` and creates the
  associated college. Do not share that key publicly.
- Registration and login issue short-lived access tokens and rotating refresh
  tokens. Logout revokes refresh sessions and invalidates outstanding access
  tokens for the account.
- Email verification and password recovery use one-time, hashed tokens.
  Delivery requires SMTP configuration; without SMTP, token values are never
  returned by the API and email delivery is logged as unavailable.
- Student signup requires an approved college, degree, branch, and graduation
  year. Saving the student profile with a roll number links the account to the
  placement roster. HR signup includes company details and remains blocked from
  normal API access until the company is verified. Pending HR accounts can
  authenticate only to upload their own private company verification PDF.
- Roles are `TPO`, `HR`, `Student`, and `PlatformAdmin`. “Placement Team” is a TPO-managed
  contact list, not a separate account role.
- Platform Admin routes provide dashboard counts, college/company verification
  queues, private verification-document access, approval/rejection/correction
  decisions with reviewer history, and platform settings. Provision the first
  Platform Admin explicitly with `INITIAL_ADMIN_NAME`, `INITIAL_ADMIN_EMAIL`,
  `INITIAL_ADMIN_PHONE`, and `INITIAL_ADMIN_PASSWORD`, then run
  `python -m backend.provision_admin` from the project root. Provisioning
  refuses to create a second Platform Admin.
- TPOs can manage only their own college, student roster, placement team, and
  events. Jobs created by a TPO belong to that college. TPOs can view global
  and own-college jobs, but can modify only own-college jobs.
- HR can view and manage only global jobs (`collegeId: null`).
- Students can browse active, unexpired jobs and filter by the eligibility
  fields exposed by the job listing API. Students can save and apply to
  opportunities, and can access only their own profile, saved jobs, and
  applications.
- Application status updates are available only to a TPO/HR account authorized
  to manage the associated job. Students may withdraw their applications or
  accept/decline offers; authorized TPO/HR users may move applications through
  review, shortlist, interview, offer, and rejection transitions. Status
  history is retained for changes made after the history table was introduced.
- Jobs/events that predate college ownership remain global/readable; TPOs
  cannot edit or delete those legacy records.
- Access tokens are signed with HS256, expire after 30 minutes by default, and
  require a private server-side `JWT_SECRET_KEY`. The frontend keeps the token
  in `sessionStorage` for the current browser tab.
- Authentication endpoints have process-local per-IP rate limits. Deployments
  with multiple workers or instances should replace this limiter with a shared
  store before scaling horizontally.
- SMTP settings are `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`,
  `SMTP_FROM_EMAIL`, and `FRONTEND_URL`. Optional expiry settings are
  `EMAIL_VERIFICATION_EXPIRE_MINUTES` and `PASSWORD_RESET_EXPIRE_MINUTES`.

## Routes

- `POST /api/auth/register`, `POST /api/auth/login`
- `POST /api/auth/register/hr` accepts the HR registration form's camelCase JSON
  payload and creates a company and HR profile pending administrator approval.
- `GET|PATCH /api/hr/company/` (HR company profile)
- `PUT /api/hr/company/verification-document` accepts a company-verification PDF
  up to 5 MB.
- `POST /api/auth/token`, `POST /api/auth/refresh`, `POST /api/auth/logout`,
  `GET /api/auth/me`
- `POST /api/auth/verify-email`, `/resend-verification`, `/forgot-password`,
  and `/reset-password`
- `GET /api/admin/dashboard/stats`, `/colleges`, `/companies`,
  `/settings` (PlatformAdmin)
- `GET /api/admin/colleges/{id}` and `/companies/{id}` (PlatformAdmin)
- `POST /api/admin/colleges/{id}/approve`, `/reject`, `/request-corrections`
  and corresponding `/companies/{id}` decisions (PlatformAdmin)
- `GET /api/admin/colleges/{id}/verification-document` and corresponding
  company document route (PlatformAdmin)
- `PATCH /api/admin/settings` (PlatformAdmin)
- `PUT /api/hr/company/verification-document` (HR account; own company)
- `GET|POST /api/jobs`, `GET|PUT|PATCH|DELETE /api/jobs/{job_id}` (TPO/HR scopes)
- `POST /api/jobs/{job_id}/publish`, `/close`, and `/reopen` (authorized job managers)
- `GET /api/jobs/active` (active, unexpired opportunities with job and
  eligibility filters)
- `POST /api/opportunities/saved`, `GET /api/opportunities/saved`,
  `DELETE /api/opportunities/saved/{saved_id}` (Student)
- `POST /api/applications`, `GET /api/applications/me` (Student)
- `GET /api/applications/{application_id}` and
  `GET /api/applications/{application_id}/history` (owner or authorized manager)
- `POST /api/applications/{application_id}/withdraw` and `/decision` (Student)
- `GET /api/jobs/{job_id}/applications` (authorized TPO/HR)
- `PATCH /api/applications/{application_id}/status` (authorized TPO/HR)
- `GET /api/students/{student_id}/applications` and `/api/tpo/placements`
  (own-college TPO)
- `GET|POST /api/events`, `GET|PUT|DELETE /api/events/{event_id}`
- `GET|POST /api/colleges`, `GET /api/colleges/me`,
  `GET|PUT|DELETE /api/colleges/{college_id}`
- `GET|PATCH /api/colleges/{college_id}/placement-contact`
- `PUT|GET /api/colleges/me/logo` and
  `PUT|GET /api/colleges/me/verification-document` (own-college TPO)
- `GET|POST /api/students`, `GET|PUT|DELETE /api/students/{student_id}`
- `GET|PUT /api/students/{student_id}/profile`
- `GET|PUT /api/students/me/profile`
- `PUT|GET /api/students/me/resume`
- `GET|POST /api/live-projects` and project application/team/workspace routes
- `GET|POST /api/placement-team`, `PUT|DELETE /api/placement-team/{member_id}`
- `GET /api/dashboard/stats`, `GET /api/health`

## Module 0/1 request and response notes

- `POST /api/auth/register` accepts `RegistrationCreate`. TPO registration
  includes `registrationKey`, `designation`, and `college`; HR registration
  includes `designation` and `company` (`companyName`, `website`, `industry`,
  optional `companySize`, `headquarters`, `country`, and `recruitmentEmail`).
- The standalone HR form posts its camelCase payload to
  `POST /api/auth/register/hr`; the server assigns the HR role and does not
  accept a caller-supplied role.
  Student registration requires an approved college and academic details;
  saving a roll number in the profile links the student to the placement roster.
- `POST /api/auth/login` and `/api/auth/token` return `TokenResponse` with
  `accessToken`, `refreshToken`, `expiresIn`, and a password-free `UserRead`.
  `/api/auth/refresh` accepts `refreshToken` and rotates it. `/api/auth/logout`
  accepts the current refresh token and requires a bearer access token.
- `/api/auth/verify-email` and `/api/auth/reset-password` accept one-time
  `token` values. Password reset also accepts `newPassword`. The forgot and
  resend-verification routes always return a generic message to avoid account
  enumeration.
- `PUT /api/companies/me` accepts the company details above and is available
  only to its authenticated pending HR account. The multipart
  `PUT /api/hr/company/verification-document` accepts a PDF up to 5 MB.
  Private storage keys and filesystem paths are never included in responses.
- Platform Admin decision routes accept no body for approval and
  `{"notes":"..."}` for rejection or correction requests. Company/college
  list routes return arrays, with `X-Total-Count`, `X-Page`, and
  `X-Page-Size` pagination headers. Detail responses include associated
  verification history and safe contact details.
- Protected routes return `401` for missing, expired, revoked, or inactive
  credentials; `403` for an authenticated role without permission; `404` for
  missing records/documents; `409` for duplicate/conflicting records or invalid
  review transitions; `413` for oversized documents; and `422` for invalid
  request data.

Request and response property names use camelCase where the frontend uses
camelCase. College registration rejects an existing identity when normalized
college name + city + state, college code, or institution email matches.
Changing college name, code, or institution email sets organization
verification back to `Pending` and requires identity review. Student listing
supports `search`, `branch`, `graduationYear`, `profileStatus`, `page`,
`pageSize`, `sortBy`, and `sortOrder`; paged results remain arrays and include
`X-Total-Count`, `X-Page`, and `X-Page-Size`.

Job create/update supports category, employment type, work mode, salary
currency, required skills/branches/graduation years, minimum CGPA, maximum
backlogs, experience limits/level, recruitment type, walk-in flag, application
URL, and target college IDs. Draft jobs may omit publication details;
publication requires location, job type, work mode, and a current-or-future
deadline. Salary is display text, so numeric salary-range filtering is not
supported.
Listing supports text/category/location/employment/work-mode/branch/year/
experience/recruitment/walk-in/required-skill filters, pagination, and sorting.
Job status is derived as `Expired` when an active opening's deadline has
passed. Students are filtered using exact branch and graduation-year
requirements, case-insensitive skill substring matching, a 0–10 CGPA threshold,
maximum backlog count, and recorded experience. A Fresher job accepts missing
experience as zero, while an Experienced job requires positive recorded
experience.

College logos (PNG/JPEG/WebP, up to 2 MB) and verification PDFs (up to 10 MB)
are stored using private local storage with generated filenames and owner-only
API access. Configure a private persistent storage location with appropriate
filesystem permissions and backups; never place uploads under a public static
directory. College and company verification statuses are reviewed by a
Platform Admin, with decisions recorded in verification history. Platform
maintenance mode is currently a stored setting only; it is not yet enforced
across API requests. CSV import and HR/company connection workflows are not
implemented.

Integration tests require a **dedicated PostgreSQL test database**. Create a
separate database (for example, `CREATE DATABASE tpp_test OWNER tpp_user;`);
never reuse the application database. From the repository root, set
`TPP_TEST_DATABASE_URL` and run the full suite with pytest.

```powershell
$env:TPP_TEST_DATABASE_URL = "postgresql+psycopg://<user>:<password>@<host>:<port>/<test_database>"
backend\.venv\Scripts\python.exe -m pytest -q
```

The PostgreSQL fixture creates missing original API tables on a fresh test
database. It does not upgrade existing tables. The dashboard tests use separate
SQLite fixtures. The two API versions have independent SQLAlchemy registries
because their table names overlap and their columns differ.

For an existing database, inspect `backend\.venv\Scripts\python.exe -m alembic -c alembic.ini heads` and review revisions before applying
`backend\.venv\Scripts\python.exe -m alembic -c alembic.ini upgrade head`.
The Module 0/1 revision is additive and chains from
`f3b7a2c91d40`; it adds company, token-session, verification-history, and
platform-settings tables plus user account/session columns. Do not downgrade
or reset a database to apply it.

Tests use rollback-only transactions on that separate database, so test-created
rows are not committed. Do not point `TPP_TEST_DATABASE_URL` at a development or
production database.

Generate deployment secrets locally rather than copying the example values:

```powershell
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

Use independent generated values for `JWT_SECRET_KEY` and
`TPO_REGISTRATION_KEY`.
