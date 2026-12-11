# Windows PowerShell Global Installer for GEO-SEO Skill (Antigravity & Codex)
param(
    [ValidateSet("antigravity", "codex", "both")]
    [string]$Target = "antigravity",
    [switch]$InstallVenv
)

$ErrorActionPreference = "Stop"
$RepoRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$SkillSrc = Join-Path $RepoRoot ".agents\skills\geo-seo"
$ReqFile  = Join-Path $RepoRoot "requirements.txt"

function Install-SkillTo([string]$DestRoot, [string]$Label) {
    $DestSkill = Join-Path $DestRoot "geo-seo"
    Write-Host "Installing geo-seo skill to $Label ($DestSkill) ..." -ForegroundColor Cyan
    New-Item -ItemType Directory -Force -Path $DestSkill | Out-Null
    Copy-Item -Path "$SkillSrc\*" -Destination $DestSkill -Recurse -Force
    Copy-Item -Path $ReqFile -Destination (Join-Path $DestSkill "requirements.txt") -Force

    if ($InstallVenv) {
        Write-Host "Creating Python virtual environment in $DestSkill\.venv ..." -ForegroundColor Cyan
        python -m venv (Join-Path $DestSkill ".venv")
        & (Join-Path $DestSkill ".venv\Scripts\python.exe") -m pip install --upgrade pip
        & (Join-Path $DestSkill ".venv\Scripts\python.exe") -m pip install -r $ReqFile
    }
    Write-Host "Installed to $Label successfully!" -ForegroundColor Green
}

if ($Target -in @("antigravity", "both")) {
    Install-SkillTo (Join-Path $env:USERPROFILE ".gemini\config\skills") "Antigravity"
}
if ($Target -in @("codex", "both")) {
    Install-SkillTo (Join-Path $env:USERPROFILE ".codex\skills") "OpenAI Codex"
}

Write-Host "`nDone! Restart Antigravity / Codex or open a new session to load 'geo-seo'." -ForegroundColor Yellow
