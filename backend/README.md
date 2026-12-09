# Backend

The backend is a FastAPI application using SQLAlchemy and PostgreSQL. Configure
either `DATABASE_URL` or all five `DB_*` settings in `backend/.env`. The backend
does not fall back to SQLite and fails fast if PostgreSQL settings are missing.

## Run locally

From the project root:

```powershell
python -m venv backend\.venv
backend\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
backend\.venv\Scripts\python.exe -m uvicorn backend.main:app --reload
```

Keep PostgreSQL connection settings in `backend/.env` (never commit that file),
or set `DATABASE_URL` in the process environment.
The Module 2/20 routes reuse the existing `jobs` and `colleges` schema and add no
migration. For a fresh database only, review pending revisions before running
`backend\.venv\Scripts\python.exe -m alembic upgrade head`.

The interactive API reference is at `/docs`. The React development origin
`http://localhost:5173` is allowed by CORS.

> The current API is an unauthenticated development backend. Login verifies a
> password but does not issue a session token, and data routes do not enforce
> authorization. Do not expose it to untrusted networks.

## Routes

- `POST /api/auth/register`, `POST /api/auth/login`
- `GET|POST /api/jobs`, `GET|PUT|DELETE /api/jobs/{job_id}`
- `GET /api/jobs/active` (active, dated, not-expired student opportunities)
- `GET|POST /api/events`, `GET|PUT|DELETE /api/events/{event_id}`
- `GET|POST /api/colleges`, `GET|PUT|DELETE /api/colleges/{college_id}`
- `GET|PATCH /api/colleges/{college_id}/placement-contact`
- `GET|POST /api/students`, `GET|PUT|DELETE /api/students/{student_id}`
- `GET|PUT /api/students/{student_id}/profile`
- `GET|POST /api/placement-team`, `DELETE /api/placement-team/{member_id}`
- `GET /api/dashboard/stats`, `GET /api/health`

Request and response property names use camelCase where the frontend uses
camelCase. College listing supports `search`, `city`, `state`, and `collegeType`.
Job listing supports `search`, `title`, `company`, `location`, `jobType`,
`eligibility`, and `status` filters. Job status is derived as `Expired` when an
active opening's deadline has passed; the dedicated `/api/jobs/active` endpoint
excludes closed, expired, and undated records.

Run the integration tests with:

```powershell
backend\.venv\Scripts\python.exe -m unittest discover -s backend\tests -v
```

Tests use the configured PostgreSQL database within rollback-only transactions,
so test-created rows are not committed.
