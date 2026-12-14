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

Stop the process using the port or start the application on another available port.

For Vite, for example:

```powershell
npm run dev -- --port 5174
```

If you change the frontend port, update the backend CORS and `FRONTEND_URL` configuration as required.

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