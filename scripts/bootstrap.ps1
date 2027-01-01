<#
.SYNOPSIS
    First-time bootstrap of the AGI Era overlay on a NEW machine.
.DESCRIPTION
    Prerequisites:
      - Official DSH desktop 0.4.0-rc.2 installed; launched once so that
        %USERPROFILE%\.dsh\profiles\desktop exists, then quit.
      - Node 24 available (DSH bundles one; or install from nodejs.org).
    Steps:
      1) Apply overlay config files (package.json, pnpm-lock.yaml, cordis.*, etc.)
      2) corepack pnpm install --frozen-lockfile -> restores all 18 plugins
      3) Re-apply overlay (pnpm install overwrites the 4 patched client.js, incl. dsh-mcp WorkBuddy UI)
      4) Print remaining manual steps (API keys, SenseVoice model, auto-sync task)
.EXAMPLE
    .\scripts\bootstrap.ps1
#>
param([string]$NodeDir = "")
$ErrorActionPreference = "Stop"
$Repo = Split-Path -Parent $PSScriptRoot
$ProfileDir = Join-Path $env:USERPROFILE ".dsh\profiles\desktop"
$Apply = Join-Path $PSScriptRoot "apply.ps1"

function Step($m) { Write-Host "[bootstrap] $m" -ForegroundColor Cyan }
function Ok($m)   { Write-Host "[bootstrap] OK  $m" -ForegroundColor Green }
function Warn($m) { Write-Host "[bootstrap] WARN $m" -ForegroundColor Yellow }

if (-not (Test-Path $ProfileDir)) {
    throw "Desktop profile not found: $ProfileDir`nInstall official DSH desktop 0.4.0-rc.2, launch it once (then quit), and re-run bootstrap."
}
Ok "Desktop profile found: $ProfileDir"

# Resolve Node (and its corepack/pnpm)
$nodeExe = if ($NodeDir -ne "") { Join-Path $NodeDir "node.exe" } else { (Get-Command node -ErrorAction Stop).Source }
if (-not $NodeDir) { $NodeDir = Split-Path -Parent $nodeExe }
$env:PATH = "$NodeDir;$env:PATH"
$env:GIT_SSL_NO_VERIFY = "true"
$corepack = Join-Path $NodeDir "corepack.cmd"
$pnpmShim = Join-Path $NodeDir "pnpm.cmd"

Step "Applying overlay config..."
& $Apply
if ($LASTEXITCODE -ne 0) { throw "initial apply failed" }

if (-not (Test-Path $pnpmShim)) {
    if (Test-Path $corepack) {
        Step "Enabling pnpm via corepack..."
        & $corepack enable pnpm --install-directory $NodeDir 2>&1 | Out-Null
    }
}
if (-not (Test-Path $pnpmShim)) {
    throw "pnpm not available. Enable corepack ('corepack enable pnpm') or install pnpm, then re-run bootstrap."
}
$ps1 = Join-Path $NodeDir "pnpm.ps1"
if (Test-Path $ps1) { Remove-Item -LiteralPath $ps1 -Force -ErrorAction SilentlyContinue }

Step "Installing 18 plugins via pnpm (frozen lockfile)..."
Push-Location $ProfileDir
try {
    & $pnpmShim install --frozen-lockfile --ignore-scripts 2>&1 | Select-Object -Last 12
    if ($LASTEXITCODE -ne 0) { throw "pnpm install failed" }
} finally { Pop-Location }
Ok "Plugins installed"

Step "Re-applying overlay (restores patched client.js after pnpm install)..."
& $Apply
if ($LASTEXITCODE -ne 0) { throw "final apply failed" }

Write-Host ""
Write-Host "=== Remaining manual steps (cannot be automated) ===" -ForegroundColor Yellow
Write-Host "1. Configure API keys in %USERPROFILE%\.dsh\.credentials.yaml (see secrets.env.example)"
Write-Host "   Required env keys: LLMTOKEN_API_KEY, SCNET_API_KEY (and any others you use)"
Write-Host "2. Local语音: copy SenseVoice int8 + Silero VAD models to"
Write-Host "   %LOCALAPPDATA%\dsh-voice-mode\models\csukuangfj\  (or run official voice input once to download)"
Write-Host "3. Register auto-sync task: .\scripts\install-task.ps1"
Write-Host "4. Launch DSH desktop and verify top tabs: 对话 / 过程 / 房间 / 用量"
