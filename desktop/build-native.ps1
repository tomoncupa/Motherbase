# Builds the native windows: real Windows programs with no browser in them.
#
#   powershell -ExecutionPolicy Bypass -File build-native.ps1
#
# The compiler and the drawing libraries (WPF) are both inside Windows, so
# there is nothing to install. Everything in lib\store goes inside each exe.

$ErrorActionPreference = 'Stop'
$dir = Split-Path -Parent $MyInvocation.MyCommand.Path
$net = 'C:\Windows\Microsoft.NET\Framework64\v4.0.30319'
$lib = Join-Path $dir 'lib\store'
$src = Join-Path $dir 'native'
$res = Get-ChildItem $lib -Filter *.dll | ForEach-Object { "-resource:$($_.FullName),$($_.Name)" }

function Build($name, $icon, $files) {
  $out = Join-Path $dir $name
  # a running program cannot be written over, but it can be moved aside
  $old = "$out.old"
  if (Test-Path $old) { try { Remove-Item $old -Force -ErrorAction Stop } catch {} }
  if (Test-Path $out) {
    try { [IO.File]::Open($out, 'Open', 'ReadWrite', 'None').Close() }
    catch { if (-not (Test-Path $old)) { Rename-Item $out (Split-Path -Leaf $old) } }
  }
  $code = @('Native.cs') + $files | ForEach-Object { Join-Path $src $_ }
  & "$net\csc.exe" -nologo -optimize -target:winexe -platform:x64 -out:"$out" -win32icon:"$dir\$icon" `
    -reference:System.dll -reference:System.Drawing.dll -reference:System.Windows.Forms.dll -reference:System.Core.dll -reference:System.Web.Extensions.dll -reference:System.Numerics.dll `
    -reference:"$net\WPF\PresentationFramework.dll" -reference:"$net\WPF\PresentationCore.dll" `
    -reference:"$net\WPF\WindowsBase.dll" -reference:"$net\System.Xaml.dll" `
    -reference:"$lib\Jint.dll" -reference:"$lib\Acornima.dll" `
    @res @code
  if ($LASTEXITCODE -ne 0) { Write-Output "$name failed."; exit $LASTEXITCODE }
  Write-Output "Built:  $out"
}

Build 'STATUS strip.exe' 'status.ico' @('Widget.cs', 'Desk.cs', 'Check.cs', 'Chores.cs', '..\FoodGuess.cs')
