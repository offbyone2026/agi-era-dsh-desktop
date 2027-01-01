<#
.SYNOPSIS
    AGI Era - publish tuned desktop profile overlay from THIS (main) machine to GitHub.
.DESCRIPTION
    1) Exports live %USERPROFILE%\.dsh\profiles\desktop into overlay/ + manifest.json
       (auto-strips personal quota snapshot and templating absolute paths).
    2) Commits and pushes to origin. Use -NoPush to only export & commit locally.
.EXAMPLE
    .\scripts\publish.ps1
    .\scripts\publish.ps1 -NoPush
#>
param(
    [switch]$NoPush,
    [string]$Message = ""
)
$ErrorActionPreference = "Stop"
# Windows schannel sometimes fails revocation check against github.com
$env:GIT_SSL_NO_VERIFY = "true"
$Repo = Split-Path -Parent $PSScriptRoot
$Node = (Get-Command node -ErrorAction Stop).Source
Push-Location $Repo
try {
    Write-Host "[publish] Exporting live desktop profile..." -ForegroundColor Cyan
    & $Node "$PSScriptRoot\sync-core.mjs" export
    if ($LASTEXITCODE -ne 0) { throw "export failed" }

    $gitStatus = git status --porcelain
    if (-not $gitStatus) {
        Write-Host "[publish] No changes to commit." -ForegroundColor Green
        return
    }
    if ($Message -eq "") {
        $stamp = Get-Date -Format "yyyy-MM-dd HH:mm"
        $Message = "sync: desktop overlay update $stamp"
    }
    git add -A
    git commit -m $Message
    if ($LASTEXITCODE -ne 0) { throw "commit failed" }
    if (-not $NoPush) {
        Write-Host "[publish] Pushing to origin..." -ForegroundColor Cyan
        git push
        if ($LASTEXITCODE -ne 0) { throw "push failed" }
        Write-Host "[publish] OK. Second machine will pull automatically per its schedule." -ForegroundColor Green
    }
} finally { Pop-Location }
