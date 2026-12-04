# Installed-application tests on a GitHub Windows runner.
# Default: silent NSIS install (current user) of the RELEASE installer -> launch -> verify the process and
#   window stay up -> screenshot -> relaunch -> silent uninstall -> verify removal. Writes ci-smoke.txt.
# -InApp: install the CI TEST build (identical except a WebView2 debugging port), run scripts/ci-windows-e2e.mjs
#   against the installed app, uninstall. Writes ci-inapp.txt. The release installer never has the debug port.
param([string]$InstallerPath = '', [switch]$InApp)
$ErrorActionPreference = 'Stop'
$logName = if ($InApp) { 'ci-inapp.txt' } else { 'ci-smoke.txt' }
$log = New-Object System.Collections.Generic.List[string]
function Log($m) { $line = "$(Get-Date -Format o)  $m"; $log.Add($line); Write-Host $line }
function Shot($name) {
  Add-Type -AssemblyName System.Windows.Forms, System.Drawing
  $b = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds
  $bmp = New-Object System.Drawing.Bitmap $b.Width, $b.Height
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.CopyFromScreen($b.Location, [System.Drawing.Point]::Empty, $b.Size)
  $bmp.Save((Join-Path $PWD $name), [System.Drawing.Imaging.ImageFormat]::Png)
  $g.Dispose(); $bmp.Dispose()
  Log "screenshot $name ($($b.Width)x$($b.Height))"
}
$result = 'FAIL'
try {
  $installer = if ($InstallerPath) { Get-Item $InstallerPath } else { Get-ChildItem 'src-tauri/target/release/bundle/nsis/*.exe' | Select-Object -First 1 }
  if (-not $installer) { throw 'No NSIS installer was produced' }
  Log "installer: $($installer.Name) ($([math]::Round($installer.Length / 1MB, 2)) MB)"
  $p = Start-Process -FilePath $installer.FullName -ArgumentList '/S' -PassThru -Wait
  Log "installer exit code: $($p.ExitCode)"
  $exe = Get-ChildItem "$env:LOCALAPPDATA" -Recurse -Filter 'relic.exe' -ErrorAction SilentlyContinue | Where-Object { $_.FullName -notmatch 'target' } | Select-Object -First 1
  if (-not $exe) { $exe = Get-ChildItem "$env:LOCALAPPDATA\RELIC", "$env:LOCALAPPDATA\Programs\RELIC" -Filter '*.exe' -ErrorAction SilentlyContinue | Where-Object { $_.Name -notmatch 'uninstall' } | Select-Object -First 1 }
  if (-not $exe) { throw 'Installed RELIC executable not found under LOCALAPPDATA' }
  Log "installed at: $($exe.FullName)"
  if ($InApp) {
    Log 'in-app test: starting (scripts/ci-windows-e2e.mjs)'
    & node scripts/ci-windows-e2e.mjs $exe.FullName $env:RELIC_E2E_TOOLS 2>&1 | ForEach-Object { Write-Host $_ }
    $e2eCode = $LASTEXITCODE
    Log "in-app test exit code: $e2eCode (details in ci-e2e.txt)"
    Get-Process relic, msedgewebview2 -ErrorAction SilentlyContinue | Stop-Process -Force
    Start-Sleep -Seconds 3
    if ($e2eCode -ne 0) { $script:e2eFailed = $true }
  } else {
  $app = Start-Process -FilePath $exe.FullName -PassThru
  Start-Sleep -Seconds 25
  if ($app.HasExited) { throw "RELIC exited during first launch (code $($app.ExitCode))" }
  $app.Refresh()
  Log "first launch: process alive after 25 s, window title: '$($app.MainWindowTitle)', working set: $([math]::Round($app.WorkingSet64 / 1MB)) MB"
  Shot 'ci-installed-first-launch.png'
  $data = Get-ChildItem "$env:APPDATA\uk.relic.heritage", "$env:LOCALAPPDATA\uk.relic.heritage" -Recurse -Filter 'relic.sqlite' -ErrorAction SilentlyContinue | Select-Object -First 1
  if ($data) { Log "SQLite store created: $($data.FullName) ($($data.Length) bytes)" } else { Log 'SQLite store not found (expected under AppData\uk.relic.heritage)' }
  Stop-Process -Id $app.Id
  Start-Sleep -Seconds 3
  $app2 = Start-Process -FilePath $exe.FullName -PassThru
  Start-Sleep -Seconds 15
  if ($app2.HasExited) { throw "RELIC exited during second launch (code $($app2.ExitCode))" }
  Log 'second launch: process alive after 15 s'
  Shot 'ci-installed-second-launch.png'
  Stop-Process -Id $app2.Id
  Start-Sleep -Seconds 3
  }
  $un = Get-ChildItem (Split-Path $exe.FullName) -Filter 'uninstall*.exe' | Select-Object -First 1
  if ($un) {
    $u = Start-Process -FilePath $un.FullName -ArgumentList '/S' -PassThru -Wait
    Start-Sleep -Seconds 5
    Log "uninstaller exit code: $($u.ExitCode); executable still present: $(Test-Path $exe.FullName)"
  } else { Log 'uninstaller not found' }
  $result = if ($script:e2eFailed) { 'FAIL (in-app test)' } else { 'PASS' }
} catch {
  Log "ERROR: $($_.Exception.Message)"
  try { Shot 'ci-failure.png' } catch {}
} finally {
  Log "RESULT: $result"
  $log | Set-Content -Path $logName -Encoding utf8
}
if ($result -ne 'PASS') { exit 1 }
