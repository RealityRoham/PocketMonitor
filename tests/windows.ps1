$ErrorActionPreference = 'Stop'
if ($env:RUNNER_OS -ne 'Windows' -or $env:GITHUB_ACTIONS -ne 'true') {
    throw 'Run this test in an isolated Windows Actions worker.'
}
$Build = Join-Path (Get-Location) 'dist'
$Lab = Join-Path $env:RUNNER_TEMP ("PM-آزمون پوشه " + [guid]::NewGuid())
$Install = Join-Path $Lab 'custom install'
$Portable = Join-Path $Lab 'portable'
$Setup = Join-Path $Build 'PocketMonitor-Setup.exe'
$Data = Join-Path $env:APPDATA 'PocketMonitor'
if (Test-Path $Data) { throw 'Refusing to overwrite an existing profile.' }
New-Item -ItemType Directory -Path $Lab | Out-Null
function Invoke-InstallerCheck([string]$File, [string]$Arguments) {
    $Process = Start-Process -FilePath $File -ArgumentList $Arguments -PassThru
    if (-not $Process.WaitForExit(120000)) { throw "Timeout for $File" }
    if ($Process.ExitCode -ne 0) { throw "Installer exit $($Process.ExitCode)" }
}
function Test-DesktopWindow([string]$File) {
    $App = Start-Process -FilePath $File -PassThru
    try {
        $Opened = $false
        for ($Index=0; $Index -lt 90; $Index++) {
            Start-Sleep -Milliseconds 500
            $App.Refresh()
            if ($App.HasExited) { throw "Early exit for $File" }
            if ($App.MainWindowHandle -ne 0 -and $App.Responding -and $App.MainWindowTitle -eq 'PocketMonitor') {
                $Opened = $true
                break
            }
        }
        if (-not $Opened) { throw 'Application window unavailable' }
        if (-not $App.CloseMainWindow() -or -not $App.WaitForExit(30000)) { throw 'Application did not close normally' }
    } finally {
        if (-not $App.HasExited) { Stop-Process -Id $App.Id -Force }
    }
}
Expand-Archive (Join-Path $Build 'PocketMonitor-Portable.zip') -DestinationPath $Portable
Test-DesktopWindow (Join-Path $Portable 'PocketMonitor.exe')
Invoke-InstallerCheck $Setup "/S /D=$Install"
$Exe = Join-Path $Install 'app\PocketMonitor.exe'
Test-DesktopWindow $Exe
$Probe = Join-Path $Data 'keep.txt'
Set-Content -LiteralPath $Probe -Value 'preserve'
$Main=Join-Path $Install 'app\resources\app\main.js'
Remove-Item -LiteralPath $Main
Invoke-InstallerCheck $Setup "/S /D=$Install"
if ((Get-FileHash $Main).Hash -ne (Get-FileHash (Join-Path $Portable 'resources\app\main.js')).Hash) { throw 'Repair mismatch' }
$Agent = Join-Path $Install 'app\resources\app\PocketMonitorAgent.phar'
if ((Get-FileHash $Agent).Hash -ne (Get-FileHash (Join-Path $Build 'PocketMonitorAgent.phar')).Hash) { throw 'Agent mismatch' }
Invoke-InstallerCheck (Join-Path $Install 'Uninstall.exe') '/S'
for ($i=0; $i -lt 60 -and (Test-Path $Exe); $i++) { Start-Sleep -Milliseconds 500 }
if ((Test-Path $Exe) -or ((Get-Content $Probe) -ne 'preserve')) { throw 'Uninstall or retention failure' }
Write-Output 'Portable launch, installation, installed launch, repair and uninstall checks passed.'
