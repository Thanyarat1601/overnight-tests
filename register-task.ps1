# =====================================================
# Register Windows Task Scheduler entry to run nightly
# Run this ONCE manually (admin PowerShell)
# =====================================================

$here = Split-Path -Parent $MyInvocation.MyCommand.Definition
$script = Join-Path $here "run-and-report.ps1"

$action = New-ScheduledTaskAction `
  -Execute "powershell.exe" `
  -Argument "-NoProfile -ExecutionPolicy Bypass -File `"$script`"" `
  -WorkingDirectory $here

# Run daily at 02:00
$trigger = New-ScheduledTaskTrigger -Daily -At 2am

$settings = New-ScheduledTaskSettingsSet `
  -AllowStartIfOnBatteries `
  -DontStopIfGoingOnBatteries `
  -StartWhenAvailable `
  -ExecutionTimeLimit (New-TimeSpan -Minutes 90)

Register-ScheduledTask `
  -TaskName "DoctorEaseOvernightTest" `
  -Description "Run e2e tests for Use Course modal nightly + send Line report" `
  -Action $action `
  -Trigger $trigger `
  -Settings $settings `
  -Force

Write-Host "Task 'DoctorEaseOvernightTest' registered. Will run daily at 02:00."
Write-Host "Check with: Get-ScheduledTask -TaskName DoctorEaseOvernightTest"
