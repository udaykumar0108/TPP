# TPP Modules 23–25

Separate React/Vite frontend and FastAPI backend for opportunity participation, expanded notifications/discovery, and role-based navigation. The backend persists users, opportunities, participations, notification preferences, and notifications in PostgreSQL (SQLite is available for a quick local check).

See [TESTING.md](./TESTING.md) for tester setup, demo roles, automated checks, and end-to-end scenarios.

## Start the database

From the project root, run `docker compose up -d postgres`. PostgreSQL listens on `localhost:5432`.

## Start the backend

In PowerShell:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
```

The local PostgreSQL configuration uses a dedicated cluster at `%LOCALAPPDATA%\TPP\postgres-data`, database `tpp`, and port `5433`. It has its own generated `tpp_app` login and JWT secret in the ignored `backend\.env` file. The existing PostgreSQL service on port `5432` is left untouched. In pgAdmin, connect to host `127.0.0.1`, port `5433`, database `tpp`, username `tpp_app`; retrieve the generated password from your local ignored `.env` file.

Start or restart the API with:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\start-local.ps1
```

Open `http://localhost:8000/docs` for the interactive API documentation. The script starts the PostgreSQL cluster on `127.0.0.1:5433` if needed, applies Alembic migrations, seeds local demo accounts and opportunities, and starts the API. Stop the API with `Ctrl+C`; stop the isolated database when desired with:

```powershell
& "C:\Program Files\PostgreSQL\17\bin\pg_ctl.exe" -D "$env:LOCALAPPDATA\TPP\postgres-data" stop
```

For Docker instead, start `docker compose up -d postgres`, copy `backend\.env.example` to `backend\.env` only if you do not already have a local config, then set its `DATABASE_URL` to `postgresql+psycopg://tpp:tpp@localhost:5432/tpp` and set a private `JWT_SECRET_KEY` of at least 32 characters. SQLite is only needed for isolated automated tests.

For a local-only UI smoke test, initialize demo identities and copy the printed token into the frontend sign-in form:

```powershell
python -m app.seed_demo
```

This creates `student@example.test`, `provider@example.test`, and `admin@example.test`, plus a sample event and internship, in the configured database. The sample provider is marked approved so provider screens can be exercised. Demo identities are not a production authentication mechanism.

## Start the frontend

In a second PowerShell terminal:

```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```

Open `http://localhost:5173`. The token entry screen accepts a bearer token from the shared platform authentication service (or a local demo token). Tokens are kept in `sessionStorage` and cleared on sign-out.

## Implemented modules

- **Module 23:** opportunity registration, participant list/review, cancellation, attendance, progress, completion, and certificate reference support.
- **Module 24:** typed category/search discovery, in-app notifications, unread counts, preferences, publish/status/attendance/completion alerts, and hourly registration deadline reminders.
- **Module 25:** API-provided role navigation with server-side role, provider approval, and ownership checks on protected actions.

All protected API requests require a signed JWT whose `sub` claim is the database user ID. Roles and provider approval are read from the database, not trusted from token claims or hidden frontend links. Existing account/organization verification and opportunity CRUD workflows are assumed to remain in their corresponding platform modules.

## API overview

- `GET /api/opportunities`, `GET /api/opportunities/{id}`
- `POST /api/opportunities`, `POST /api/opportunities/{id}/publish`
- `POST /api/opportunities/{id}/register`
- `GET /api/students/me/participations`
- `GET /api/providers/me/participants`
- `PATCH /api/participations/{id}/status`
- `POST /api/participations/{id}/cancel`
- `POST /api/participations/{id}/attendance`
- `PATCH /api/participations/{id}/progress`
- `POST /api/participations/{id}/complete`
- `GET /api/notifications`, `/unread-count`, `/preferences`
- `PATCH /api/notifications/{id}/read`, `/read-all`, `/preferences`
- `GET /api/navigation`
