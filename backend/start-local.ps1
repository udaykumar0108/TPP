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

# The configured Alembic chain targets the legacy backend.models schema.
# app.seed_demo initializes the active app.models metadata additively.
& $python -m app.seed_demo
if ($LASTEXITCODE -ne 0) {
    throw "Demo-data initialization failed."
}

& $python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
