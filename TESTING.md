# TPP Modules 23–25 Tester Guide

This guide covers opportunity participation, opportunity discovery and notifications, and role-based navigation. Use a local/test database only. Do not use demo accounts, test records, or the cleanup instructions against production data.

## 1. Start the application

### Preconfigured local PostgreSQL setup

The local development machine uses PostgreSQL at `127.0.0.1:5434`, database `tpp`. From the project root, start the API and database in a PowerShell terminal:

```powershell
Set-Location .\backend
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\start-local.ps1
```

In another terminal, start the frontend:

```powershell
Set-Location .\frontend
npm.cmd run dev -- --host 127.0.0.1
```

Open:

- Frontend: <http://127.0.0.1:5173>
- API health: <http://127.0.0.1:8000/health>
- Interactive API documentation: <http://127.0.0.1:8000/docs>

The PostgreSQL application password and JWT signing key are generated locally and stored in `backend\.env`. Do not copy that file into source control or share it. The application database is configured for the local machine; another tester should use a separate test database and its own secrets.

### Docker database on another machine

From the project root:

```powershell
docker compose up -d postgres
Set-Location .\backend
Copy-Item .env.example .env
```

Edit `backend\.env` for the Docker database (`postgresql+psycopg://tpp:tpp@localhost:5432/tpp`) and replace `JWT_SECRET_KEY` with a private random value of at least 32 characters. Then install backend dependencies, initialize active tables and demo data, and run:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python -m app.seed_demo
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

In another terminal, install and start the frontend:

```powershell
Set-Location .\frontend
npm.cmd install
npm.cmd run dev
```

## 2. Demo accounts and tokens

Run `python -m app.seed_demo` from the backend folder. It creates or reuses these local test accounts and prints a bearer token for each:

| Account | Role | Test purpose |
| --- | --- | --- |
| `student@example.test` | Student | Discover opportunities, register, track participation, read notifications |
| `provider@example.test` | Approved provider | Publish opportunities and manage participants |
| `admin@example.test` | Admin | Exercise admin-authorized API actions |

Paste the chosen token into **Connect your account** in the frontend. Tokens are local testing credentials, not real sign-in credentials. They are stored in the browser's session storage and removed when signing out. Never use these demo accounts outside an isolated test database.

## 3. Automated checks

Run backend tests from `backend`:

```powershell
.\.venv\Scripts\python.exe -m pytest -q
```

The API tests use an isolated in-memory SQLite database and do not alter the configured PostgreSQL data. The checked-in Alembic revisions target a legacy schema; do not run them against the active app database.

Run frontend checks from `frontend`:

```powershell
npm.cmd run build
npm.cmd audit
```

## 4. Manual UI test checklist

Use the student and provider tokens separately. Check each outcome and record the browser, date, and any issue.

### Student

1. Sign in with the student token. Confirm the menu shows **Discover opportunities**, **Notifications**, **Notification preferences**, and **My registrations**.
2. Confirm the seeded workshop and internship appear. Search by title and filter by opportunity type.
3. Open an opportunity's **Details** view. Confirm its type, category, location, start date, and registration deadline are shown.
4. Register for the workshop. Confirm a success message; if approval is required, the registration should later show **PENDING**.
5. Open **My registrations**. Confirm status, progress, attendance, and certificate information are displayed. Cancel an active registration and verify the row updates.
6. Open **Notifications**. Check empty/loading/error states as applicable, unread styling, linked opportunity navigation, **Mark all as read**, and unread count.
7. Open **Notification preferences**, change a preference, save, reload, and confirm the selection persists.
8. Try opening `/provider/participants` directly as a student. The page should deny access.
9. At a narrow viewport, toggle the mobile navigation and confirm links open and the menu closes after selection.

### Approved provider

1. Sign out and sign in with the provider token.
2. Confirm **Participants** is present in navigation.
3. Open **Participants** and search by participant email or opportunity title.
4. For a test registration awaiting review, approve or reject it; confirm the student receives a status notification.
5. For an active participant, set attendance (Present, Absent, or Excused), add progress through the API if required, and mark completion with an optional certificate reference.
6. Confirm the student sees the updated status, attendance, progress, and certificate status.

## 5. API workflow and expected results

Use the bearer token for the role shown. Example PowerShell request:

```powershell
$token = "<paste token printed by app.seed_demo>"
$headers = @{ Authorization = "Bearer $token" }
Invoke-RestMethod -Uri "http://127.0.0.1:8000/api/opportunities" -Headers $headers
```

| Test | Request/action | Expected result |
| --- | --- | --- |
| Authentication | `GET /api/navigation` without a token | `401` |
| Discovery | `GET /api/opportunities?search=workshop` as student | `200`, only published opportunities |
| Create | `POST /api/opportunities` as approved provider | `201`, draft opportunity |
| Publish | `POST /api/opportunities/{id}/publish` as owning provider | `200`, opportunity becomes visible |
| Registration | `POST /api/opportunities/{id}/register` as student | `201`; `PENDING` if provider review is required, otherwise `REGISTERED` |
| Duplicate registration | Repeat the same registration | `409` |
| Student records | `GET /api/students/me/participations` | Only the signed-in student's records |
| Provider records | `GET /api/providers/me/participants` | Only the provider's participants; search and pagination work |
| Review | `PATCH /api/participations/{id}/status` with `APPROVED` or `REJECTED` | `200`; only the owning provider can review |
| Invalid transition | Try to set a pending participation to `REGISTERED` through review API | `422` |
| Attendance/progress | `POST .../attendance`, `PATCH .../progress` | `200`; progress must be between 0 and 100 |
| Complete | `POST /api/participations/{id}/complete` | `200`, status `COMPLETED`, progress `100` |
| Cancellation | `POST /api/participations/{id}/cancel` as owner student | `200` for an active registration; completed registrations return `409` |
| Notification read | `GET /api/notifications`, then `PATCH /api/notifications/{id}/read` | Only recipient's notification is visible/read |
| Read all | `PATCH /api/notifications/read-all`, then `GET /api/notifications/unread-count` | `200`; unread count becomes `0` |
| Preferences | `GET` and `PATCH /api/notifications/preferences` | Saved preferences are returned for that user |
| Navigation | `GET /api/navigation` as student/provider | Items vary by role and provider approval |
| Deadline | Register for an opportunity with a past deadline | `409` |
| Deadline reminder | Create a test registration with a deadline within 24 hours | Reminder appears after the reminder task runs |

To run the deadline-reminder task immediately instead of waiting for its hourly schedule, use the backend folder:

```powershell
.\.venv\Scripts\python.exe -c "from app.tasks import send_deadline_reminders; send_deadline_reminders()"
```

Use the API docs for request schemas and the exact fields required by each endpoint. Create test opportunities with a unique title prefix such as `QA-<tester>-<date>` so records are identifiable and isolated from the seeded examples.

## 6. Database and test-data checks

Check PostgreSQL readiness:

```powershell
& "C:\Program Files\PostgreSQL\17\bin\pg_isready.exe" -h 127.0.0.1 -p 5433 -U tpp_app -d tpp
```

The connection settings are in the local, ignored `backend\.env`. In pgAdmin, the preconfigured machine uses host `127.0.0.1`, port `5433`, database `tpp`, and username `tpp_app`.

Use only a disposable test database for manual API writes. Prefer unique `QA-...` opportunity names, note the generated opportunity/participation IDs, and remove only those test records after checking notification references. Do not run broad deletes or cleanup queries against a shared or production database.

## 7. Test record

For each issue, record:

- Tester, date, browser, and frontend/backend build.
- Role used and test case.
- Expected result and actual result.
- HTTP status and relevant response/error (remove tokens and personal data).
- Steps to reproduce and screenshot/log location, if applicable.

## 8. Scope and limitations

This guide tests the implemented opportunity, participation, notification, and navigation workflows. The demo token screen relies on the shared authentication contract; it does not implement full registration, password reset, email delivery, or production identity management. Do not treat passing local tests as production security or load-test certification.
