<#
.SYNOPSIS
    Register a Windows Scheduled Task to auto-pull & apply the overlay on the SECOND machine.
.DESCRIPTION
    Runs apply.ps1 -Quiet at logon and every 30 minutes. No elevated rights required
    (runs as the current user, in the user's own context).
.EXAMPLE
    .\scripts\install-task.ps1
    .\scripts\install-task.ps1 -IntervalMinutes 15
    .\scripts\install-task.ps1 -Remove
#>
param(
    [int]$IntervalMinutes = 30,
    [switch]$Remove
)
$ErrorActionPreference = "Stop"
$TaskName = "AGI Era - DSH Overlay Auto Sync"
$Repo = Split-Path -Parent $PSScriptRoot
$Apply = Join-Path $PSScriptRoot "apply.ps1"
$Action = New-ScheduledTaskAction -Execute "powershell.exe" `
    -Argument "-NoProfile -ExecutionPolicy Bypass -File `"$Apply`" -Quiet" `
    -WorkingDirectory $Repo

if ($Remove) {
    Unregister-ScheduledTask -TaskName $TaskName -Confirm:$false -ErrorAction SilentlyContinue
    Write-Host "[task] Removed: $TaskName" -ForegroundColor Yellow
    return
}

$tLogon = New-ScheduledTaskTrigger -AtLogOn -User $env:USERNAME
$tRepeat = New-ScheduledTaskTrigger -Once -At (Get-Date) `
    -RepetitionInterval (New-TimeSpan -Minutes $IntervalMinutes) `
    -RepetitionDuration (New-TimeSpan -Days 3650)
$Triggers = @($tLogon, $tRepeat)
$Settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries `
    -StartWhenAvailable -ExecutionTimeLimit (New-TimeSpan -Minutes 5)
Register-ScheduledTask -TaskName $TaskName -Action $Action -Trigger $Triggers -Settings $Settings -Force | Out-Null
Write-Host "[task] Registered: $TaskName (logon + every $IntervalMinutes min)" -ForegroundColor Green
Write-Host "[task] Log: $env:LOCALAPPDATA\agi-era-sync\apply.log" -ForegroundColor Green
