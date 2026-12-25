# install-store-task.ps1 - have Windows start Store.exe at sign-in.
#
#     powershell -ExecutionPolicy Bypass -File "C:\Users\user\Downloads\Motherbase\desktop\install-store-task.ps1"
#
# A task and not a shortcut, so it can also be set up from a Claude session:
# what one of those writes under AppData is a copy only it can see, and a
# program Windows itself starts writes to the real folder.
# `-Remove` closes the program and takes the task away. The rows it copied
# stay in %LOCALAPPDATA%\Motherbase.

param([switch]$Remove)

$ErrorActionPreference = 'Stop'
$name = 'Motherbase Store'
$exe  = Join-Path $PSScriptRoot 'Store.exe'

if ($Remove) {
    Stop-ScheduledTask -TaskName $name -ErrorAction SilentlyContinue
    Unregister-ScheduledTask -TaskName $name -Confirm:$false
    Write-Host "Removed the task. Store.exe no longer starts with Windows."
    return
}

if (-not (Test-Path $exe)) { throw "Store.exe is not next to this file: $exe. Run build-store.ps1 first." }

$me = "$env:USERDOMAIN\$env:USERNAME"
$action = New-ScheduledTaskAction -Execute $exe -WorkingDirectory $PSScriptRoot
$principal = New-ScheduledTaskPrincipal -UserId $me -LogonType Interactive -RunLevel Limited
$logon = New-ScheduledTaskTrigger -AtLogOn -User $me

# It runs all day, so no time limit, and it comes back if it ever fails.
$settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries `
    -ExecutionTimeLimit ([TimeSpan]::Zero) -MultipleInstances IgnoreNew `
    -RestartCount 3 -RestartInterval (New-TimeSpan -Minutes 5)

Register-ScheduledTask -TaskName $name -Action $action -Trigger $logon -Principal $principal `
    -Settings $settings -Description 'Keeps this PC''s own copy of every Motherbase row' -Force | Out-Null
Start-ScheduledTask -TaskName $name

Write-Host "Done. Store.exe is running, and Windows starts it when you sign in."
