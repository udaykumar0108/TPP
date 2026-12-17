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

The local PostgreSQL configuration uses database `tpp` on port `5434`. It reuses a server already listening there or starts the dedicated cluster at `%LOCALAPPDATA%\TPP\postgres-data` if needed. The existing PostgreSQL service on port `5432` is left untouched. In pgAdmin, connect to host `127.0.0.1`, port `5434`, database `tpp`, username `tpp_app`; retrieve the generated password from your local ignored `.env` file.

Start or restart the API with:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\start-local.ps1
```

Open `http://localhost:8000/docs` for the interactive API documentation. The script uses PostgreSQL on `127.0.0.1:5434`, reuses an existing server there or starts the dedicated local cluster if needed, initializes missing active application tables, seeds local demo accounts and opportunities, and starts the API. It does not apply the legacy Alembic chain. Stop the API with `Ctrl+C`. Only stop the database with the command below if the script started the dedicated local cluster; an already-running PostgreSQL service is left untouched.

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
# Training & Placement Platform (TPP)

A web-based Training and Placement Platform designed to connect colleges, students, and companies through a centralized system.

The platform provides role-based access for:

- Platform Admin
- Training and Placement Officer (TPO)
- Human Resources (HR)
- Students

## 1. Technology Stack

### Backend
- Python
- FastAPI
- SQLAlchemy
- PostgreSQL
- Alembic
- JWT Authentication
- Pydantic
- Uvicorn

### Frontend
- React 19
- Vite
- JavaScript (JSX)
- Tailwind CSS 4
- React Router
- Axios
- Lucide React

### Database
- PostgreSQL
- pgAdmin (database management)

## 2. Project Structure

```text
TPP-Platform/
│
├── backend/
│   ├── alembic/
│   │   └── versions/
│   │
│   ├── app/
│   │   ├── api/
│   │   │   └── v1/
│   │   │       └── endpoints/
│   │   ├── core/
│   │   ├── db/
│   │   ├── dependencies/
│   │   ├── models/
│   │   ├── schemas/
│   │   ├── services/
│   │   └── main.py
│   │
│   ├── venv/
│   ├── requirements.txt
│   ├── alembic.ini
│   └── .env
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── pages/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── utils/
│   │   ├── App.jsx
│   │   └── main.jsx
│   │
│   ├── package.json
│   └── vite.config.js
│
└── README.md
```

## 3. Prerequisites

Install the following software before setting up the project.

| Software | Recommended version |
|---|---|
| Python | 3.12 |
| Node.js | 22 LTS or compatible |
| npm | Installed with Node.js |
| PostgreSQL | 16 or compatible |
| pgAdmin | Latest |
| Visual Studio Code | Latest |
| Git | Latest |

### Verify installations

Open PowerShell:

```powershell
python --version
node --version
npm --version
git --version
```

Check PostgreSQL is installed and its service is running.

## 4. Database Setup

### Step 1: Open pgAdmin

1. Open pgAdmin.
2. Connect to your PostgreSQL server.
3. Expand Databases.
4. Right-click Databases.
5. Select Create → Database.

### Step 2: Create the database

Use the following database name:

```text
tpp_platform_db
```

If your existing project database has a different name, use that name in the backend configuration instead.

### Step 3: Verify the database

Open Query Tool and execute:

```sql
SELECT current_database();
```

The result should show your TPP database name.

## 5. Backend Setup

Open a new PowerShell terminal.

### Step 1: Navigate to backend

```powershell
cd D:\TPP-Platform\backend
```

### Step 2: Create a virtual environment

If the `venv` folder does not already exist:

```powershell
python -m venv venv
```

### Step 3: Activate virtual environment

```powershell
.\venv\Scripts\Activate.ps1
```

If PowerShell blocks activation, run:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
```

Then activate again:

```powershell
.\venv\Scripts\Activate.ps1
```

### Step 4: Install backend dependencies

```powershell
python -m pip install --upgrade pip
pip install -r requirements.txt
```

### Step 5: Configure environment variables

Create the following file:

```text
backend/.env
```

Add your actual PostgreSQL username, password, database name, secret key, and initial admin credentials.

```env
DATABASE_URL=postgresql+psycopg://postgres:YOUR_PASSWORD@localhost:5432/tpp_platform_db

SECRET_KEY=REPLACE_WITH_A_LONG_RANDOM_SECRET
ALGORITHM=HS256

ACCESS_TOKEN_EXPIRE_MINUTES=30
REFRESH_TOKEN_EXPIRE_DAYS=7

INITIAL_ADMIN_EMAIL=admin@example.com
INITIAL_ADMIN_PASSWORD=REPLACE_WITH_A_STRONG_PASSWORD

SMTP_HOST=
SMTP_PORT=587
SMTP_USER=
SMTP_PASSWORD=
SMTP_FROM_EMAIL=

FRONTEND_URL=http://localhost:5173

EMAIL_VERIFICATION_EXPIRE_MINUTES=30
PASSWORD_RESET_EXPIRE_MINUTES=30
```

**Important:**

- Replace `YOUR_PASSWORD` with your PostgreSQL password.
- Replace the initial admin email and password with your intended credentials.
- Generate a strong, unique `SECRET_KEY`.
- Do not commit `.env` to Git.
- Configure SMTP credentials to enable email verification and password-reset email delivery.
- Keep `ACCESS_TOKEN_EXPIRE_MINUTES=30` for normal development.

If your PostgreSQL password contains special URL characters, URL-encode them in `DATABASE_URL`.

### Step 6: Run database migrations

Make sure you are inside the backend directory and the virtual environment is activated.

```powershell
alembic upgrade head
```

This applies all existing database migrations.

Check the current migration:

```powershell
alembic current
```

The output should show the latest migration revision.

### Step 7: Start the backend server

```powershell
uvicorn app.main:app --reload
```

Backend URL:

```text
http://127.0.0.1:8000
```

Swagger API documentation:

```text
http://127.0.0.1:8000/docs
```

ReDoc documentation:

```text
http://127.0.0.1:8000/redoc
```

Keep this terminal running.

## 6. Frontend Setup

Open a second PowerShell terminal.

### Step 1: Navigate to frontend

```powershell
cd D:\TPP-Platform\frontend
```

### Step 2: Install frontend dependencies

```powershell
npm install
```

### Step 3: Start the frontend development server

```powershell
npm run dev
```

The frontend will normally be available at:

```text
http://localhost:5173
```

Keep this terminal running.

### Step 4: Build the frontend

To verify that the frontend compiles successfully:

```powershell
npm run build
```

To run ESLint:

```powershell
npm run lint
```

## 7. Run the Complete Application

For normal development, run the backend and frontend in separate terminals.

### Terminal 1 – Backend

```powershell
cd D:\TPP-Platform\backend

.\venv\Scripts\Activate.ps1

uvicorn app.main:app --reload
```

### Terminal 2 – Frontend

```powershell
cd D:\TPP-Platform\frontend

npm run dev
```

### Open the application

Frontend:

http://localhost:5173

Backend:

http://127.0.0.1:8000

API documentation:

http://127.0.0.1:8000/docs

## 8. Initial Platform Admin

The backend configuration supports initial admin provisioning through:

```env
INITIAL_ADMIN_EMAIL=admin@example.com
INITIAL_ADMIN_PASSWORD=YOUR_STRONG_PASSWORD
```

Use the configured initial admin credentials to sign in.

Do not create a public Platform Admin registration option.

For security, keep the initial admin password private and change it according to your deployment policy.

## 9. Authentication Overview

The authentication module supports:

- TPO registration
- HR registration
- Student registration
- Email verification
- Login
- Access token generation
- Refresh token generation
- Refresh token rotation
- Logout and refresh token revocation
- Forgot password
- Reset password
- Current user details
- Role-based authorization
- Account status validation

### Important authentication API routes

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/v1/auth/login` | Login |
| POST | `/api/v1/auth/register/tpo` | TPO registration |
| POST | `/api/v1/auth/register/hr` | HR registration |
| POST | `/api/v1/auth/register/student` | Student registration |
| GET | `/api/v1/auth/me` | Current user |
| POST | `/api/v1/auth/refresh` | Refresh tokens |
| POST | `/api/v1/auth/logout` | Logout |
| POST | `/api/v1/auth/verify-email` | Verify email |
| POST | `/api/v1/auth/forgot-password` | Request password reset |
| POST | `/api/v1/auth/reset-password` | Reset password |

For the latest request and response schemas, use Swagger:

http://127.0.0.1:8000/docs

## 10. Database Migrations

The project uses Alembic for database schema management.

### Check current migration

```powershell
alembic current
```

### View migration history

```powershell
alembic history
```

### Apply all migrations

```powershell
alembic upgrade head
```

### Generate a migration after model changes

```powershell
alembic revision --autogenerate -m "describe_your_changes"
```

Review the generated migration file before applying it.

Then run:

```powershell
alembic upgrade head
```

Do not delete or manually modify applied migrations without understanding the database impact.

## 11. Troubleshooting

### Problem 1: PostgreSQL connection error

Check:

- PostgreSQL service is running.
- Database exists.
- Database username and password are correct.
- Port number is correct.
- `DATABASE_URL` in `backend/.env` is correct.

### Problem 2: Python module not found

Activate the virtual environment:

```powershell
cd D:\TPP-Platform\backend

.\venv\Scripts\Activate.ps1

pip install -r requirements.txt
```

### Problem 3: Alembic migration error

Check the migration state:

```powershell
alembic current
alembic history
```

Verify the database URL and migration configuration before applying further changes.

### Problem 4: Frontend cannot connect to backend

Check:

- Backend server is running.
- Backend is accessible at `http://127.0.0.1:8000`.
- Frontend API base URL in `src/services/authService.js` points to the correct backend.
- CORS configuration permits the frontend origin.

### Problem 5: Frontend dependency error

Run:

```powershell
cd D:\TPP-Platform\frontend

npm install

npm run dev
```

### Problem 6: Port already in use

The frontend is fixed to `127.0.0.1:5173` and fails to start if that port is
already occupied. Stop the process using port 5173 rather than switching to a
different frontend port.

## 12. Development Guidelines

1. Create separate modules for independent business functionality.
2. Keep API endpoints inside the appropriate endpoint files.
3. Keep database models inside `app/models/`.
4. Keep Pydantic schemas inside `app/schemas/`.
5. Keep business logic inside `app/services/`.
6. Keep authentication and shared security logic inside `app/core/` and `app/dependencies/`.
7. Use Alembic migrations for database changes.
8. Use Axios services for frontend API integration.
9. Use React Context for shared authentication state.
10. Test backend APIs using Swagger or Postman before frontend integration.
11. Run frontend builds before considering frontend integration complete.
12. Never commit credentials, JWTs, refresh tokens, or environment files.

## 13. Git Setup

From the project root:

```powershell
cd D:\TPP-Platform

git init

git status
```

Ensure `.gitignore` excludes sensitive and generated files, including:

```gitignore
# Environment files
.env
.env.*

# Python
__pycache__/
*.py[cod]
venv/
.venv/
.pytest_cache/

# Frontend
node_modules/
dist/

# IDE
.vscode/

# Logs
*.log
```

Review the ignore rules before committing.

## 14. Project Status

This project is under active development.

Features and modules are being implemented and integrated incrementally.

Always check the current API documentation and project source code before depending on a feature or endpoint.

---

**Training & Placement Platform (TPP)**

Backend: FastAPI

Frontend: React + Vite

Database: PostgreSQL
