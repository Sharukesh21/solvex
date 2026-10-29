# PhysicsAI Platform - Local Bootstrapper (TN Board Physics AI)
Write-Host ""
Write-Host "  ============================================" -ForegroundColor Cyan
Write-Host "   ⚡  PhysicsAI - TN Board Physics Platform" -ForegroundColor Cyan
Write-Host "   Tamil Nadu State Board (Class 9-12)" -ForegroundColor Cyan
Write-Host "  ============================================" -ForegroundColor Cyan
Write-Host ""

# Set working directory to project root
$ProjectRoot = $PSScriptRoot
$env:PYTHONPATH = "$ProjectRoot"

# ─── Load .env ───────────────────────────────────────────────────────
Write-Host "0. Loading environment variables from .env..." -ForegroundColor Yellow
$envFile = Join-Path $ProjectRoot ".env"
if (Test-Path $envFile) {
    Get-Content $envFile | ForEach-Object {
        $line = $_.Trim()
        if ($line -and $line -notmatch "^#") {
            $parts = $line -split "=", 2
            if ($parts.Count -eq 2) {
                $key = $parts[0].Trim()
                $val = $parts[1].Trim()
                [System.Environment]::SetEnvironmentVariable($key, $val, "Process")
            }
        }
    }
    Write-Host "   .env loaded." -ForegroundColor Green
} else {
    Write-Host "   WARNING: .env file not found!" -ForegroundColor Red
}

# ─── Start Docker Compose Database ───────────────────────────────
Write-Host "1. Booting PostgreSQL and Redis (Docker Compose)..." -ForegroundColor Yellow
Start-Process -NoNewWindow -Wait -FilePath "docker-compose" -ArgumentList "-f", "docker-compose.db.yml", "up", "-d"
Start-Sleep -Seconds 3

# ─── Start FastAPI Backend ───────────────────────────────────────
Write-Host "2. Booting FastAPI Backend on Port 8000..." -ForegroundColor Yellow
# Run migrations before starting the backend
Start-Process -NoNewWindow -Wait -FilePath "python" -ArgumentList "-m", "backend.migrations.migrate_users"
Start-Process -NoNewWindow -Wait -FilePath "python" -ArgumentList "-m", "backend.migrations.migrate_chapters"

$backend = Start-Process -NoNewWindow -PassThru -FilePath "python" `
    -ArgumentList "-m", "uvicorn", "backend.main:app", "--reload", "--host", "127.0.0.1", "--port", "8000" `
    -WorkingDirectory $ProjectRoot

# ─── Start Next.js Frontend ──────────────────────────────────────
Write-Host "3. Booting Next.js React Frontend on Port 3001..." -ForegroundColor Yellow
$frontend = Start-Process -NoNewWindow -PassThru -FilePath "npm.cmd" `
    -ArgumentList "run", "dev" `
    -WorkingDirectory "$ProjectRoot\frontend"

Write-Host ""
Write-Host "============================================" -ForegroundColor Cyan
Write-Host "  All services dispatched!" -ForegroundColor Green
Write-Host "  Backend API  → http://localhost:8000" -ForegroundColor White
Write-Host "  API Docs     → http://localhost:8000/api/docs" -ForegroundColor White
Write-Host "  Platform     → http://localhost:3001" -ForegroundColor White
Write-Host "============================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Press Ctrl+C or close this window to stop all services." -ForegroundColor Gray

# Keep the window open so user sees logs
Wait-Process -Id $frontend.Id
