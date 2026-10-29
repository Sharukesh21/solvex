# load_env_and_run.ps1 — Load .env and run TN Physics ingestion with embeddings
$ProjectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$envFile = Join-Path $ProjectRoot ".env"

# Load .env into current process environment
Write-Host "Loading environment from .env..." -ForegroundColor Cyan
Get-Content $envFile | ForEach-Object {
    $line = $_.Trim()
    if ($line -and $line -notmatch "^#") {
        $parts = $line -split "=", 2
        if ($parts.Count -eq 2) {
            $key = $parts[0].Trim()
            $val = $parts[1].Trim()
            [System.Environment]::SetEnvironmentVariable($key, $val, "Process")
            Write-Host "  SET $key" -ForegroundColor Gray
        }
    }
}

# Set PYTHONPATH
$env:PYTHONPATH = $ProjectRoot

Write-Host ""
Write-Host "Running TN Physics Ingestion with Gemini Embeddings..." -ForegroundColor Yellow
Write-Host "(This will generate vector embeddings for all chapters)" -ForegroundColor Gray
Write-Host ""

python -m backend.scripts.ingest_tn_physics

Write-Host ""
Write-Host "Ingestion complete!" -ForegroundColor Green
