<#
.SYNOPSIS
    AGI Era - pull latest overlay from GitHub and apply to THIS machine's desktop profile.
.DESCRIPTION
    Designed for the SECOND machine (and safe to run on the main machine too).
    1) git pull --ff-only
    2) Verifies manifest.json sha256, expands {{USERPROFILE}} / {{LOCALAPPDATA}},
       writes only changed files into %USERPROFILE%\.dsh\profiles\desktop.
    3) Prints a restart hint when anything changed.
    NOTE: Never touches .credentials.yaml, quota, sessions, or any API key.
.EXAMPLE
    .\scripts\apply.ps1
    .\scripts\apply.ps1 -Quiet   # for scheduled task (silent unless error)
#>
param([switch]$Quiet)
$ErrorActionPreference = "Stop"
$env:GIT_SSL_NO_VERIFY = "true"
$Repo = Split-Path -Parent $PSScriptRoot
$Node = (Get-Command node -ErrorAction Stop).Source
$log = Join-Path $env:LOCALAPPDATA "agi-era-sync\apply.log"
New-Item -ItemType Directory -Force -Path (Split-Path $log) | Out-Null

function Say($m) {
    if (-not $Quiet) { Write-Host "[apply] $m" -ForegroundColor Cyan }
    Add-Content -LiteralPath $log -Value ("{0}  {1}" -f (Get-Date -Format "yyyy-MM-dd HH:mm:ss"), $m) -Encoding utf8
}

Push-Location $Repo
try {
    $before = (git rev-parse HEAD)
    git pull --ff-only 2>&1 | ForEach-Object { Say $_ }
    if ($LASTEXITCODE -ne 0) { throw "git pull failed (check network / credentials)" }
    $after = (git rev-parse HEAD)
    Say "HEAD $before -> $after"

    $out = & $Node "$PSScriptRoot\sync-core.mjs" apply 2>&1
    $out | ForEach-Object { Say $_ }
    if ($LASTEXITCODE -ne 0) { throw "apply failed" }
    if ($out -match "RESTART DSH") {
        Say "Config/patches changed -> restart DSH desktop app to take effect."
    }
} catch {
    Say ("ERROR: " + $_.Exception.Message)
    throw
} finally { Pop-Location }
