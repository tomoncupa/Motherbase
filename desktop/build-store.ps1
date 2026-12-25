# Builds Store.exe, the program that keeps the PC's own copy of every row.
#
# On its own because it shares nothing with the web windows, and building it
# must not make a new Setup for clients. build.ps1 runs it too.
#
#   powershell -ExecutionPolicy Bypass -File build-store.ps1

$ErrorActionPreference = 'Stop'
$dir = Split-Path -Parent $MyInvocation.MyCommand.Path
$csc = 'C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe'
$lib = Join-Path $dir 'lib\store'
$out = Join-Path $dir 'Store.exe'

# a running copy is asked to close; Windows lets a running exe be renamed but not replaced
if (Test-Path $out) {
  Start-Process $out '--quit' -Wait
  Start-Sleep -Seconds 1
  if (Test-Path "$out.old") { Remove-Item "$out.old" -Force -ErrorAction SilentlyContinue }
  try { Remove-Item $out -Force -ErrorAction Stop } catch { Rename-Item $out 'Store.exe.old' }
}

# Everything in lib\store goes inside the exe, so it is one file
$res = Get-ChildItem $lib -Filter *.dll | ForEach-Object { "-resource:$($_.FullName),$($_.Name)" }
& $csc -nologo -target:winexe -platform:x64 -out:"$out" -win32icon:"$dir\menu.ico" `
  -reference:System.dll -reference:System.Core.dll -reference:System.Security.dll -reference:System.Numerics.dll `
  -reference:"$lib\Jint.dll" -reference:"$lib\Acornima.dll" `
  @res (Join-Path $dir 'Store.cs')

if ($LASTEXITCODE -ne 0) { Write-Output "Store build failed."; exit $LASTEXITCODE }
Write-Output "Built:  $out"
