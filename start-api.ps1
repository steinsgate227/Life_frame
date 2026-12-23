$ErrorActionPreference = "Stop"
Push-Location $PSScriptRoot
try {
    $python = ".\life-frame\Scripts\python.exe"
    if (-not $env:DATABASE_URL -and -not ((Test-Path .env) -and (Select-String -Path .env -Pattern '^DATABASE_URL=' -Quiet -ErrorAction SilentlyContinue))) {
        docker compose -f infra/compose.yaml up -d --wait postgres
        if ($LASTEXITCODE) { throw "Start Docker Desktop and retry." }
    }
    & $python -m alembic upgrade head
    if ($LASTEXITCODE) { throw "Database migration failed." }
    & $python -m uvicorn lifeframe.main:app --app-dir services/backend/src --host 127.0.0.1 --port 8000
} finally {
    Pop-Location
}
