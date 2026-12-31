# Builds STATUS.exe, the desktop app.
#
# There is nothing to install. This uses the C# compiler that is already
# inside Windows, in the .NET Framework folder, which has shipped with every
# copy of Windows for years. The three files in lib\ are Microsoft's WebView2
# package, kept here so there is nothing to download either.
#
# Run this only if the .cs files change. Editing STATUS itself never needs a
# rebuild, because the app loads status\index.html from disk every time.
#
#   powershell -ExecutionPolicy Bypass -File build.ps1

$ErrorActionPreference = 'Stop'
$dir = Split-Path -Parent $MyInvocation.MyCommand.Path
$csc = 'C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe'

if (-not (Test-Path $csc)) {
  Write-Output "The C# compiler is not where it should be:"
  Write-Output "  $csc"
  exit 1
}

$lib = Join-Path $dir 'lib'
foreach ($need in @('Microsoft.Web.WebView2.Core.dll','Microsoft.Web.WebView2.WinForms.dll','WebView2Loader.dll')) {
  if (-not (Test-Path (Join-Path $lib $need))) {
    Write-Output "Missing $need in lib\. The WebView2 files have to sit there."
    exit 1
  }
}

$out = Join-Path $dir 'STATUS.exe'

# A running program cannot be overwritten, but Windows lets it be renamed.
# So building while STATUS or the Main Menu is open moves the old exe aside
# as <name>.old; it keeps running, and the next build deletes it.
function Free-Exe($exe) {
  $old = "$exe.old"
  if (Test-Path $old) { try { Remove-Item $old -Force -ErrorAction Stop } catch {} }
  if (Test-Path $exe) {
    try { [IO.File]::Open($exe, 'Open', 'ReadWrite', 'None').Close() }
    catch { if (-not (Test-Path $old)) { Rename-Item $exe (Split-Path -Leaf $old) } }
  }
}

# The icon is built into the exe, because a desktop shortcut and a taskbar
# pin read it from the file, never from the window. status.ico and menu.ico
# are the apps' own install icons cut to the window, the corners clear.
Free-Exe $out
& $csc -nologo -target:winexe -out:"$out" -win32icon:"$dir\status.ico" `
  -reference:System.dll -reference:System.Windows.Forms.dll -reference:System.Drawing.dll `
  -reference:"$lib\Microsoft.Web.WebView2.Core.dll" `
  -reference:"$lib\Microsoft.Web.WebView2.WinForms.dll" -reference:System.Web.Extensions.dll `
  (Join-Path $dir 'StatusApp.cs') (Join-Path $dir 'FoodGuess.cs') (Join-Path $dir 'KeyBox.cs') (Join-Path $dir 'Hosted.cs') (Join-Path $dir 'Updater.cs') (Join-Path $dir 'AutoSign.cs')

if ($LASTEXITCODE -ne 0) { Write-Output "Build failed."; exit $LASTEXITCODE }

# The exe has to find the WebView2 files, so they sit beside it. A running
# program holds them, and then the copy already there is the same file.
foreach ($f in @('Microsoft.Web.WebView2.Core.dll','Microsoft.Web.WebView2.WinForms.dll','WebView2Loader.dll')) {
  try { Copy-Item (Join-Path $lib $f) $dir -Force -ErrorAction Stop } catch {}
}

# ── the Main Menu, the suite in an ordinary window ──
# Tom's copy opens on a native board (native\Board.cs), so it is built the way
# SPEAK is; a client's copy never loads that half.
$menu = Join-Path $dir 'Main Menu.exe'
Free-Exe $menu
$net = 'C:\Windows\Microsoft.NET\Framework64\v4.0.30319'
$store = Join-Path $lib 'store'
$inside = Get-ChildItem $store -Filter *.dll | ForEach-Object { "-resource:$($_.FullName),$($_.Name)" }
& "$net\csc.exe" -nologo -target:winexe -platform:x64 -out:"$menu" -win32icon:"$dir\menu.ico" `
  -reference:System.dll -reference:System.Core.dll -reference:System.Numerics.dll -reference:System.Windows.Forms.dll -reference:System.Drawing.dll `
  -reference:System.Web.Extensions.dll `
  -reference:"$net\WPF\PresentationFramework.dll" -reference:"$net\WPF\PresentationCore.dll" -reference:"$net\WPF\WindowsBase.dll" `
  -reference:"$net\WPF\UIAutomationTypes.dll" -reference:"$net\WPF\UIAutomationProvider.dll" `
  -reference:"$net\WPF\WindowsFormsIntegration.dll" -reference:"$net\System.Xaml.dll" `
  -reference:"$store\Jint.dll" -reference:"$store\Acornima.dll" `
  -reference:"$lib\Microsoft.Web.WebView2.Core.dll" `
  -reference:"$lib\Microsoft.Web.WebView2.WinForms.dll" `
  @inside (Join-Path $dir 'MenuApp.cs') (Join-Path $dir 'ClaudeBridge.cs') (Join-Path $dir 'Downloads.cs') (Join-Path $dir 'native\Found.cs') (Join-Path $dir 'native\Tones.cs') (Join-Path $dir 'Hosted.cs') (Join-Path $dir 'SetupPage.cs') (Join-Path $dir 'Updater.cs') (Join-Path $dir 'AutoSign.cs') `
  (Join-Path $dir 'native\Native.cs') (Join-Path $dir 'native\Board.cs') (Join-Path $dir 'native\Quests.cs') (Join-Path $dir 'native\Log.cs') (Join-Path $dir 'native\Cards.cs') (Join-Path $dir 'native\Status.cs') (Join-Path $dir 'native\Food.cs') (Join-Path $dir 'native\Money.cs') (Join-Path $dir 'native\Report.cs') (Join-Path $dir 'native\Block.cs') (Join-Path $dir 'native\BlockWeek.cs') (Join-Path $dir 'native\BlockPlan.cs') (Join-Path $dir 'native\BlockFlow.cs') (Join-Path $dir 'native\Coach.cs') (Join-Path $dir 'native\CoachProg.cs') (Join-Path $dir 'native\CoachRange.cs') (Join-Path $dir 'native\Page.cs') (Join-Path $dir 'native\Dom.cs') (Join-Path $dir 'native\Css.cs') (Join-Path $dir 'native\Lay.cs') (Join-Path $dir 'native\Site.cs') (Join-Path $dir 'native\Sheet.cs') (Join-Path $dir 'native\Hand.cs') (Join-Path $dir 'native\Paint.cs') (Join-Path $dir 'native\View.cs') (Join-Path $dir 'native\Front.cs')

if ($LASTEXITCODE -ne 0) { Write-Output "Main Menu build failed."; exit $LASTEXITCODE }

# ── SPEAK.exe: the four buttons are native, a take is the page. Tom only, so not in Setup ──
$speak = Join-Path $dir 'SPEAK.exe'
Free-Exe $speak
& "$net\csc.exe" -nologo -target:winexe -platform:x64 -out:"$speak" -win32icon:"$dir\speak.ico" `
  -reference:System.dll -reference:System.Core.dll -reference:System.Numerics.dll -reference:System.Windows.Forms.dll -reference:System.Drawing.dll `
  -reference:System.Web.Extensions.dll `
  -reference:"$net\WPF\PresentationFramework.dll" -reference:"$net\WPF\PresentationCore.dll" -reference:"$net\WPF\WindowsBase.dll" `
  -reference:"$net\WPF\WindowsFormsIntegration.dll" -reference:"$net\System.Xaml.dll" `
  -reference:"$store\Jint.dll" -reference:"$store\Acornima.dll" `
  -reference:"$lib\Microsoft.Web.WebView2.Core.dll" `
  -reference:"$lib\Microsoft.Web.WebView2.WinForms.dll" `
  @inside (Join-Path $dir 'SpeakApp.cs') (Join-Path $dir 'SpeakRefine.cs') (Join-Path $dir 'Hosted.cs') (Join-Path $dir 'AutoSign.cs') `
  (Join-Path $dir 'native\Native.cs') (Join-Path $dir 'native\SpeakMini.cs')

if ($LASTEXITCODE -ne 0) { Write-Output "SPEAK build failed."; exit $LASTEXITCODE }

# ── the nightly backup, started by Windows, never seen ──
$backup = Join-Path $dir 'Backup.exe'
& $csc -nologo -target:winexe -out:"$backup" `
  -reference:System.dll -reference:System.Core.dll -reference:System.Windows.Forms.dll -reference:System.Drawing.dll `
  -reference:System.Web.Extensions.dll `
  -reference:"$lib\Microsoft.Web.WebView2.Core.dll" `
  -reference:"$lib\Microsoft.Web.WebView2.WinForms.dll" `
  (Join-Path $dir 'Backup.cs') (Join-Path $dir 'Hosted.cs') (Join-Path $dir 'AutoSign.cs')

if ($LASTEXITCODE -ne 0) { Write-Output "Backup build failed."; exit $LASTEXITCODE }

# ── Store.exe, the PC's own copy of every row. Tom only, so not in Setup ──
& (Join-Path $dir 'build-store.ps1')
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

# ── the package for someone else: one Setup.exe holding both programs ──
# Tom, 2026-10-27. Everything it installs is built into it, so it is one file
# to send. It installs a copy that opens the client address (Setup.cs).
# Named for the day it was built (Tom, 2026-11-04: "Date the file name"), so
# a file sent or downloaded says how new it is. Only the newest is kept.
Get-ChildItem $dir -Filter 'Motherbase Setup*.exe' | Remove-Item -Force
$setup = Join-Path $dir ('Motherbase Setup ' + (Get-Date -Format 'yyyy-MM-dd') + '.exe')
$res = @()
foreach ($f in @('STATUS.exe','Main Menu.exe','setup.html')) { $res += "-resource:$(Join-Path $dir $f),$f" }
foreach ($f in @('Microsoft.Web.WebView2.Core.dll','Microsoft.Web.WebView2.WinForms.dll','WebView2Loader.dll')) { $res += "-resource:$(Join-Path $lib $f),$f" }
& $csc -nologo -target:winexe -out:"$setup" -win32icon:"$dir\menu.ico" `
  -reference:System.dll -reference:System.Windows.Forms.dll -reference:System.Drawing.dll `
  @res (Join-Path $dir 'Setup.cs')

if ($LASTEXITCODE -ne 0) { Write-Output "Setup build failed."; exit $LASTEXITCODE }

Write-Output "Built:"
Write-Output "  $out"
Write-Output "  $menu"
Write-Output "  $speak"
Write-Output "  $backup"
Write-Output "  $setup"
Write-Output ""
Write-Output "Double click it. STATUS opens as the widget, with its button on the taskbar."
