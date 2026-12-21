$ErrorActionPreference = "Stop"

$postgresBin = "C:\Program Files\PostgreSQL\17\bin"
$postgresPort = 5434
$postgresData = Join-Path $env:LOCALAPPDATA "TPP\postgres-data"
$postgresLog = Join-Path (Join-Path $env:LOCALAPPDATA "TPP") "logs\postgresql.log"
$python = Join-Path $PSScriptRoot ".venv\Scripts\python.exe"

if (-not (Test-Path (Join-Path $PSScriptRoot ".env"))) {
    throw "backend\.env is missing. Configure DATABASE_URL and JWT_SECRET_KEY first."
}
if (-not (Test-Path $python)) {
    throw "Backend virtual environment not found. Create it and install backend\requirements.txt first."
}
if (Test-Path -LiteralPath (Join-Path $PSScriptRoot ".env.dashboard.local")) {
    # Existing PostgreSQL 18 installation. Never initialize or seed the shared database.
    Set-Location $PSScriptRoot
    & $python -c "from app.database import engine; from app.models import User; from sqlalchemy import select; c=engine.connect(); assert c.exec_driver_sql('select current_database(),current_schema(),inet_server_port()').one()==('tpp','public',5432) and User.__table__.name=='dashboard_users'; c.execute(select(User.id).limit(1)); c.close()"
    if ($LASTEXITCODE -ne 0) {
        throw "Could not verify the dashboard connection to tpp.public on port 5432."
    }
    & $python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
    exit $LASTEXITCODE
}
if (-not (Test-Path $postgresData)) {
    throw "Local PostgreSQL data directory not found. Initialize PostgreSQL before starting the API."
}

Set-Location $PSScriptRoot
$pgCtl = Join-Path $postgresBin "pg_ctl.exe"
$pgIsReady = Join-Path $postgresBin "pg_isready.exe"
if (-not (Test-Path $pgCtl) -or -not (Test-Path $pgIsReady)) {
    throw "PostgreSQL 17 tools were not found at $postgresBin."
}

& $pgCtl -D $postgresData status *> $null
if ($LASTEXITCODE -ne 0) {
    & $pgIsReady -h 127.0.0.1 -p $postgresPort *> $null
    if ($LASTEXITCODE -ne 0) {
        & $pgCtl -D $postgresData -l $postgresLog -o "-h 127.0.0.1 -p $postgresPort" -w start
        if ($LASTEXITCODE -ne 0) {
            throw "Could not start the local PostgreSQL cluster on port $postgresPort."
        }
    }
}

# Create missing tables without populating the dashboards with demo records.
& $python -m app.init_db
if ($LASTEXITCODE -ne 0) {
    throw "Database initialization failed."
}

& $python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
