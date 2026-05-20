# =====================================================
# Overnight Test Runner - DoctorEase Use Course Modal
# Run by Windows Task Scheduler at 02:00 daily
# =====================================================

$ErrorActionPreference = 'Continue'
$here = Split-Path -Parent $MyInvocation.MyCommand.Definition
Set-Location $here

$logFile = Join-Path $here "reports\run-$(Get-Date -Format 'yyyy-MM-dd-HHmm').log"
New-Item -ItemType Directory -Path (Split-Path $logFile) -Force | Out-Null

function Log($msg) {
  $line = "[$(Get-Date -Format 'HH:mm:ss')] $msg"
  Write-Host $line
  Add-Content -Path $logFile -Value $line
}

function Test-Port($port) {
  return (Test-NetConnection -ComputerName 127.0.0.1 -Port $port -InformationLevel Quiet -WarningAction SilentlyContinue)
}

Log "==== Overnight Test Run Started ===="

# Step 0: Ensure prerequisites are running
Log "Step 0/5: Check prerequisites..."

# 0a. Apache (port 80)
if (-not (Test-Port 80)) {
  Log "  Apache not running on port 80 - starting..."
  $apacheBin = Get-ChildItem "C:\laragon\bin\apache" -Directory | Select-Object -First 1
  if ($apacheBin) {
    Start-Process "$($apacheBin.FullName)\bin\httpd.exe" -WindowStyle Hidden
    Start-Sleep -Seconds 3
  }
}
Log ("  Apache port 80: " + (Test-Port 80))

# 0b. MySQL (port 3306)
if (-not (Test-Port 3306)) {
  Log "  MySQL not running on port 3306 - starting..."
  $mysqlBin = Get-ChildItem "C:\laragon\bin\mysql" -Directory | Select-Object -First 1
  if ($mysqlBin) {
    Start-Process "$($mysqlBin.FullName)\bin\mysqld.exe" -ArgumentList "--defaults-file=$($mysqlBin.FullName)\my.ini","--standalone" -WindowStyle Hidden
    Start-Sleep -Seconds 5
  }
}
Log ("  MySQL port 3306: " + (Test-Port 3306))

# 0c. Node service (port 3004)
if (-not (Test-Port 3004)) {
  Log "  Node service not running on port 3004 - starting..."
  Start-Process node -ArgumentList "index.js" -WorkingDirectory "C:\laragon\www\doctoreasetemporary\nodejs\service" -WindowStyle Hidden
  Start-Sleep -Seconds 6
}
Log ("  Node service port 3004: " + (Test-Port 3004))

# 1. Snapshot stock
Log "Step 1/5: Snapshot stock..."
node helpers/snapshot.js backup 2>&1 | Tee-Object -Append -FilePath $logFile | Out-Null

# 2. Run Playwright tests
Log "Step 2/5: Run Playwright tests..."
npx playwright test 2>&1 | Tee-Object -Append -FilePath $logFile
$testExit = $LASTEXITCODE

# 3. Restore stock (always, even if tests failed)
Log "Step 3/5: Restore stock..."
node helpers/snapshot.js restore 2>&1 | Tee-Object -Append -FilePath $logFile | Out-Null

# 4. Save report to file
Log "Step 4/5: Save report to file..."
node helpers/file-report.js 2>&1 | Tee-Object -Append -FilePath $logFile

Log "Step 5/5: Done. Test exit code: $testExit"
Log "==== Run finished ===="
exit $testExit
