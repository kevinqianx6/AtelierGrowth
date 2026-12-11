# Windows PowerShell setup for GEO-SEO Skill (Antigravity & Codex)
$ErrorActionPreference = "Stop"

Write-Host "Creating Python virtual environment at .\.venv ..." -ForegroundColor Cyan
python -m venv .venv

Write-Host "Installing dependencies from requirements.txt ..." -ForegroundColor Cyan
.\.venv\Scripts\python.exe -m pip install --upgrade pip
.\.venv\Scripts\python.exe -m pip install -r requirements.txt

Write-Host "`nSetup complete!" -ForegroundColor Green
Write-Host "Optional (for JS-rendered browser screenshots): .\.venv\Scripts\python.exe -m playwright install chromium" -ForegroundColor Yellow
Write-Host "Skill path (auto-discovered by Antigravity & Codex): .\.agents\skills\geo-seo\SKILL.md" -ForegroundColor Cyan
