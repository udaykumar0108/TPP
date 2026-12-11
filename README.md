# TPP - Training and Placement Portal

## Frontend setup
Install Node.js, then run from the project root:

```powershell
npm.cmd ci --prefix .\frontend
npm.cmd run build --prefix .\frontend
npm.cmd run dev --prefix .\frontend
```

Frontend API default: http://localhost:8000

## Backend setup
Install Python 3.12 and PostgreSQL. Open PowerShell in the backend folder:

```powershell
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

Copy .env.example to .env and configure local database credentials and a new JWT secret.
Create the PostgreSQL database, then run:

```powershell
python -m app.init_db
python -m uvicorn app.main:app --reload
```

API documentation: http://127.0.0.1:8000/docs

Important: init_db uses SQLAlchemy create_all. It does not automatically execute SQL migration files.
Coordinate shared database changes with the integration owner.
Never share real .env files, credentials or tokens.
