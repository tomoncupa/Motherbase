# STATUS

STATUS as a real Windows program: its own window with no browser anything, a
small widget that sits above your work, and a check in that interrupts you on
purpose.

## How to open it

Double click **STATUS** on your desktop.

To keep it handy, open it once, right click its taskbar icon and choose **Pin
to taskbar**. To have it start with Windows: hold the Windows key and press R,
type `shell:startup`, press Enter, and drop a copy of the desktop shortcut in
the folder that opens.

Opening it twice does nothing. There is only ever one.

## What it does

- **The widget** is the resting state: about 320 wide, no title bar, rounded
  corners, above your other windows. It shows the last bullet you wrote with
  its time, today's mood and energy once there are any, and three controls.
  **Drag it anywhere** by its background and it stays there.
- **The status check** is meant to be in the way, and since 17 September it
  takes the **whole screen**, unless STATUS Settings, DESKTOP, How it comes,
  is Red dot or Pop up (the dot plus a Windows notification, from a tray icon that is there only while the notification shows): then a red dot sits on the widget's button and the taskbar
  icon until you press it, and it opens as a box (`due|1`, `checkin`). It comes up in front of whatever you are doing,
  takes the focus and makes a sound. There is no close button and no skip:
  SAVE is the only way out, and until every scale is pressed it names the one
  still missing. It wears a status window, and which one is in Settings,
  DESKTOP. If one comes due while you are away from the desk, it
  waits, and goes up the moment you touch the mouse or keyboard. Settings,
  DESKTOP, Wait until I am at the desk, turns that off. Answering it pushes the next one back, so the one you answered
  yourself is not followed by another ten minutes later. Walking away from one
  at night ends the night: you get one, and it closes when you answer it.
- **Ctrl+B** writes a bullet from anywhere, even from inside another program.
  Change it in STATUS Settings, DESKTOP, **Bullet shortcut**, **My own**, then press
  the keys you want. It needs Ctrl, Alt or Shift in it, because Windows will
  not give a plain letter to a program that is not in front.
- **The pencil** writes a bullet without leaving the widget. It opens on
  Entry. Enter saves, Shift and Enter makes a new line.
- **The chevron** opens the whole of STATUS. The chevron in its top bar takes
  you back to the widget.

- **The S-rank overlay** (STATUS 1.0.101): what is left for an S today, in
  a corner of the main screen (top right by default), over your windows.
  Clicks go through it and it never takes the focus. STATUS draws the picture
  and STATUS.exe places it (`ov|...`, `ovimg|...`, class `Overlay`). Every
  choice is in Settings, DESKTOP, S-RANK OVERLAY.

**No tray icon** since STATUS 1.0.102 (Tom, 2026-11-16: the tray holds SPEAK
alone). Always on top, Start with Windows, the shortcut and Quit are in
STATUS Settings, DESKTOP, THE PROGRAM. Right clicking the widget or the app
opens a menu with Open STATUS, Check in now, always on top, the shortcut and
Quit where the page has no menu of its own (2026-10-18). Coming back from the whole app after moving
it, the widget shrinks into the app's top right corner and stays there.

## Its data

STATUS.exe and the Main Menu share one store, in `desktop\data`. Since
23 September both open the hosted copy, tomoncupa.github.io/Motherbase, so
they sign in to LIVE SYNC like a phone does and hold the same rows. The first
time, they open empty and fill up once you sign in (or paste the sheet link).

To go back to the folder copy, make an empty file called
`use-folder-copy.txt` in this folder. Both programs switch together, and the
rows the folder copy had are still there. Delete the file to come back.

## How it works

It is the same STATUS. `status/index.html` is unchanged and still opens in a
browser on its own. This program is only the frame around it: it runs the page
inside Microsoft's WebView2, the engine that already ships with Windows, and
the page tells it what to be through a proper message channel.

Closing the window quits the program, so it can never sit hidden and switched
off.

## Reading Downloads, for WEALTH

`Downloads.cs` lets a suite page in the Main Menu ask for the newest files in
Downloads whose names match a pattern it sends, and gets their bytes back.
Top level of Downloads only, statement kinds of file only (pdf, xlsx, xls,
csv, tsv, txt), 25 MB at most, five per pattern at most, suite pages only.
Tom's copy only, like Claude. WEALTH's From Downloads uses it. The search itself
is `native/Found.cs`, which the native WEALTH asks with no page.

## The Main Menu's board is native

Since 2026-12-30 Tom's Main Menu opens on `native/Board.cs`: the header, the dock
and the cards of the 1920 and 3440 boards, drawn by Windows from the rows Store.exe
keeps. No browser runs until something needs a page. An app, `+ WIDGET`, `DATA`,
CLAUDE, a day's sheet or a card's settings opens the same page as before
(`MenuApp.cs`), started when the pointer rests on the dock. The page's HOME, or
closing the sheet it was opened for, brings the native board back, and ten
minutes after that the browser is let go.

CONSISTENCY, BODY HEATMAP and WEIGHT are `native/Cards.cs`. The chart's marks come
from `shared/chart.js` itself, run without a page (`_paper` in Board.cs) at the size
the card has. A window under 1440 wide, or 2880 and wider that is not 3440-shaped
(under 3640 wide and 1150 or taller), still shows the page.

QUESTS' lists are drawn in the same window by `native/Quests.cs`, which asks
`shared/quests.js` what they say. `Go` there decides which presses stay native and
which its own page answers (Calendar, Main quests, Board, the week draft), drawn by the engine below.

LOG's Day, Week, Month and Year are drawn there too, by `native/Log.cs`, which asks
`shared/log.js`. Calendar, Timeline and settings are its own page, drawn by the engine below. Older months are
read from `rows.db` a month at a time (`Brain.Reach`), always before a write to a
day in one: a row the rules have not read would be replaced, not merged.

All of BLOCK is drawn there too, by `native/Block.cs`, `native/BlockPlan.cs`,
`native/BlockFlow.cs` and `native/BlockWeek.cs`, which ask `shared/block.js`. Its settings,
Rules, Compare, Export and Print are only in its own page, drawn by the engine below. Flow measures its boxes, then asks where the lines run
(`_bflow`'s `tall`). Plan redraws only the panes whose words changed, shows Google's events as the page last
read them, and its Google Calendar button opens the web page, because signing in to Google lives there. The board lives in the rules for as long as the program
runs, as it does in the page, and takes in rows from elsewhere only while nothing is typed,
dragged or open (`_bday`'s `free`). Today's plan is published 1.5 s after a change. A list of
one number handed to `Rules.Do` reached the rules empty until 2026-12-30 (`new Array(2)`).

COACH is drawn there too, by `native/Coach.cs` (the box, the card board, the dialogs),
`native/CoachProg.cs` (Programs) and `native/CoachRange.cs`, which plays the strokes
`shared/range.js` makes on a recording canvas; all ask `shared/coach.js`. It opens on the last
42 days and reads the rest right after. What a client's history adds up to is kept until one
of their rows changes (`_ckept`). Logging and importing
open the client's TRAIN in the same window (`ClientTrain` in `native/Page.cs`), and a set logged
there is billed a moment later (`Billed`). Sends that carry photos, and a check-in whose photos have
not come in from the nightly backup, still open the web page by `{lifeos: 1, show}` (`SPOTS` in `coach/index.html`). Sends and programs go
through Store.exe (`CoPost`, `NATIVE.md`, Clients' sends): the glue's `Cloud` hands each ask out
as a file, and `_P`, a promise whose turns run inside `_crun`, keeps what `coach.js` writes after
an answer in the same recorded press. It looks when COACH is opened, and again on coming back
after five minutes; nothing polls.

STATUS' four tabs are drawn there too, by `native/Status.cs`, `Food.cs`, `Money.cs` and
`Report.cs`, which ask `shared/status.js`. A chart is laid out by `shared/chart.js` on
`_plot`'s paper (`Board.cs`) and drawn by `Plot` (`Cards.cs`). Settings and a day's SHARE PICTURE are
its own page, drawn by the engine below. Reading a label or a receipt off a photo opens the web page. It is
read in on the first press of STATUS (62 days of readings, half a year of rated lines),
and an older day a month at a time. Report's first press reads every weigh-in, meal and line
there is, and one set for each training day.

Every other app but FORM and BULLET opens there with no browser (`PAPER` in `native/Page.cs`): their own
`index.html` is run and drawn by the engine in `native/`, so nothing about them is written
twice. `NATIVE.md`, Paper, says what it can and cannot do. FORM needs video, so
it is a web page, and so is BULLET, which is never opened on a PC.

What a card says is `shared/cards.js`, in both. The page is still the board when:
the window is under 1440 or 2880 and wider, a card on the 1920 board has no
native drawing (anything but those eight kept short, and FLOW), the day line is off, or
there is no `rows.db`. `menu-app.log` says which. A client's copy is always the
page. **Off by default** until a real drag is proved on Tom's PC:
`use-native-menu.txt` beside the program turns it on, and a `--dir` test copy
always has it on.

## The Main Menu's title bar

The Main Menu keeps Windows' own title bar, because that is what drags, snaps,
resizes and holds minimise, maximise and close. Since 18 October it wears the
colour at the top of whatever page is open (Block's dark header on the home
screen), so it reads as part of the app rather than a white strip over it.
The page reports its colour once a second; `MenuApp.cs`, `Caption`.

## Claude, inside the Main Menu

A gold **CLAUDE** tab on the right edge of every page in the Main Menu opens a
chat panel (added 4 October 2026). Ask about your own data ("how's my bench
trending?") or tell it something to log ("3 sets bench 80kg for 8", "paid 450
for lunch"). Each thing it logs shows under its answer with an UNDO.

It runs the Claude program that comes with the Claude desktop app, on your
subscription, so it costs nothing extra. It reads a copy of your rows kept in
`%LOCALAPPDATA%\Motherbase\claude`, never in this repo, and it can only read
that folder. Only the Main Menu has it: STATUS.exe, the phone and browsers do not.

If it says Claude is signed out, press SIGN IN and sign in on the Claude website.

The panel is `shared/claude.js`; the window side is `ClaudeBridge.cs`.

## SPEAK.exe, the practice widget

Tom, 2026-11-10: "an always on overlay widget, so I can start a mini practice
whenever." He chose a PC widget of its own over a button on STATUS.

- It sits in the tray with **no browser running**. A click opens four buttons,
  SPEAK, FITNESS, OTHER and FREE SPEAK, drawn by Windows
  (`native/SpeakMini.cs`, since 2026-12-29). Today's takes are counted from
  Store.exe's copy.
- Opening the buttons starts the browser behind them. Pressing one shows the
  take's window, 440 by 760 in the middle of the screen, and presses the same
  button on `speak/index.html?widget=1`, so what a button does is written
  once, in the page. A second after the numbers close, the buttons come back.
- A browser window out of sight for ten minutes is closed, unless a take is
  running or being written or judged (`LetGo`). SPEAK.log says when.
- Claude's work on his takes happens in the page, so after a day with takes
  the full app is opened unseen just after midnight and two minutes after a
  start with Windows (`Overnight`), then let go the same way.
- It shares `data` with STATUS and the Main Menu, so a take made here is in
  SPEAK everywhere.
- The microphone and camera are allowed without a prompt in this window only.
- **Start with Windows** is on from its first open: `SPEAK.lnk` in the
  user's Startup folder (the Run key until 2026-11-23, which Windows skipped
  at sign-in with no error). Right click the title bar to turn it off.
- Where it sits is kept in `speak-app.txt`.
- Tom only, like SPEAK, so Setup.exe does not carry it and a change to
  `SpeakApp.cs` needs no client Setup.

## The nightly backup

Every night at 4am, and ten minutes after you sign in on a day the PC was
off at 4am, Windows starts **Backup.exe**. You never see it. It opens the
desktop programs' store, waits for live sync to catch up, and saves the whole
store to **Documents\Backups\Motherbase nightly** as
`motherbase-all-<date>.json`. The last 30 are kept; `backup.log` beside them
says what each night did. Under 2 GB free on the disk, it skips the night and
says so.

To put one back: open any app, Settings, **DATA**, **Restore**, and pick the
file. It merges: anything newer on the device is kept.

Set up once with:

```
powershell -ExecutionPolicy Bypass -File "C:\Users\user\Downloads\Motherbase\desktop\install-backup-task.ps1"
```

## Giving it to someone else

Send them **Motherbase Setup <date>.exe** (built beside this file, named for the day it was built). One file: both
programs and Microsoft's WebView2 files are inside it. Added 27 October 2026.

1. They double click it. Windows may say "Windows protected your PC" because
   the file is not signed: **More info**, then **Run anyway**.
2. It asks **Have you used Motherbase before?** and installs into their own
   AppData (no admin prompt), with Motherbase and STATUS on the desktop and in
   the Start menu, and an entry in Settings, Apps to remove it.
   Everything, their data included, sits in one folder,
   `%LOCALAPPDATA%\Programs\Motherbase`. The Start menu's Motherbase folder
   holds Motherbase, STATUS and Uninstall Motherbase. Removing it asks once
   whether to delete what is stored on that PC, and never touches a shortcut
   that opens another copy.
3. The Main Menu opens on the setup page (`setup.html`, served by
   `SetupPage.cs`). Already in the system: sign in with Google, then the
   widget. First time: sign in (or Later), what to track, how often the
   status check comes and between which hours, the widget's shortcut, on top
   and start with Windows, and a code to scan for the phone. Then STATUS opens.

Their copy opens the client address, `tomoncupa.github.io/Mainmenu-client/`,
never this one: Setup writes it into `address.txt` beside the programs, which
both read (`Hosted.cs`). No `address.txt`, as here, is Tom's copy. A client
copy has its own single-instance lock and no CLAUDE panel. If their PC has no
WebView2 (rare on Windows 10, never on 11), Setup says so with a button to get it.

**It keeps itself current** (Tom, 2026-10-28). The pages inside always came
from the site. The programs themselves now do too: half a minute after either
opens, and every six hours after, a Setup-installed copy reads
`desktop/update.txt` on its site. If that fingerprint is not its own
`Setup.exe`'s, it downloads the Setup that `update.txt` names, checks it, and
runs it with `--update`, which swaps the files in without closing anything;
the next open is the new build. No connection or a bad download changes
nothing. Your own copy never checks (`Updater.cs`).

So **a change to STATUS.exe or Main Menu.exe reaches them only through the
client build**: commit the rebuilt `Motherbase Setup <date>.exe` (and the old one's removal) with them, then
`tools/build-client.py` puts it and its `update.txt` on the client site.

To test on this PC without touching your own shortcuts:
`"Motherbase Setup <date>.exe" --dir <folder> --address http://127.0.0.1:8811/`.

## Personal Design Toolkit

Tom, 2026-11-19: "Turn this into an Exe, Name it Personal Design Toolkit."
Since 2026-11-24 it is LOADOUT (`loadout/index.html`, brief
`loadout/CLAUDE.md`) on its own, for a PC without the suite (Tom: "keep a
seperate standalone EXE"): 214 behaviour change tools as worksheets, My plan,
printing, the counter, timers and the values sort, in Block.

Double click **Personal Design Toolkit.exe**. It writes LOADOUT and the shared
files it loads to `%LOCALAPPDATA%\Personal Design Toolkit\app` and opens
`loadout/index.html?solo=1` in Edge (or Chrome) as an app window with its own
profile there, so entries stay on that PC. Solo mode makes no QUESTS todos and
hides the goal links and the home button; Settings, DATA backs up and
restores. The old toolkit's entries move into LOADOUT on the first open.

Unsigned, so Windows may say "Windows protected your PC" the first time:
More info, Run anyway.

Rebuild after every change to `loadout/index.html` or the shared files:
`py -3 desktop/toolkit/build.py`. It needs Go (`%LOCALAPPDATA%\Programs\Go`)
and `go-winres` for the icon (`go install github.com/tc-hib/go-winres@v0.3.3`).
`toolkit/page/` is the old toolkit source; nothing reads it now.

## Building it

Only needed if the `.cs` files change. Editing STATUS never needs a rebuild.

```
powershell -ExecutionPolicy Bypass -File build.ps1
```

Nothing to install: it uses the C# compiler already inside Windows, and the
three Microsoft WebView2 files in `lib\`.

## Files

| File | What it is |
|---|---|
| `STATUS.exe` | the program |
| `StatusApp.cs` `KeyBox.cs` | its source |
| `build.ps1` | rebuilds it, even while it is open: the running copy is moved aside as `.old` |
| `status.ico` `menu.ico` | the icons built into STATUS.exe and Main Menu.exe, cut from `status/icon-512.png` and the root `icon-512.png`. A shortcut reads the file's icon, never the window's |
| `lib\` | Microsoft's WebView2 files, so there is nothing to download |
| `Personal Design Toolkit.exe` | the toolkit program, built from `toolkit/` (`main.go` the launcher, `winres/` its icon and version, `build.py` copies LOADOUT in and rebuilds it) |
| `data\` | its store. Deleting this empties it; it refills from sync |
| `status-app.txt` | your shortcut, always-on-top and widget position |
| `status-app.log` | what happened on the last run, for when something misbehaves |
| `StatusDesktop.cs` | the old Chrome launcher, kept until the new one has earned its place |
| `Backup.exe` `Backup.cs` | the nightly backup and its source; reads `tools/backup.html` |
| `install-backup-task.ps1` | sets up (or `-Remove`s) the 4am task that starts it |
| `Store.exe` `Store.cs` | keeps a copy of every row on this PC, live, with no browser; what native programs read (`NATIVE.md`). Takes its own new builds, and saves every row to `Documents\Backups\Motherbase store` once a day |
| `STATUS strip.exe` `native\` | STATUS on the desktop as a real Windows program, no browser (`NATIVE.md`, Building a window): the strip, the status check, Ctrl+B, the overlay, desk time, Todoist, meal guesses and self-ticking quests. STATUS.exe starts it, and is then only the whole app, put away ten minutes after it is closed. The two are never on the screen together |
| `use-web-widget.txt` | make this empty file to have STATUS.exe do all of that itself again, in its browser |
| `build-native.ps1` | rebuilds only the native windows |
| `install-store-task.ps1` | has Windows start Store.exe at sign-in and look hourly that it is running (or `-Remove`s it) |
| `build-store.ps1` `lib\store\` | rebuilds only Store.exe, and the libraries that go inside it |
| `Motherbase Setup <date>.exe` `Setup.cs` | the package for someone else, and its source |
| `setup.html` `SetupPage.cs` | the first-run setup page, and how the Main Menu serves it |
| `Hosted.cs` | which address both programs open (`address.txt`) |
| `Updater.cs` | a given copy updating itself from the client site |

Windows only. Not in the client build, except `Motherbase Setup <date>.exe` and its
`update.txt`, which the client site carries for the update check.

## Opening from the saved copy (2026-11-16)

STATUS.exe, Main Menu.exe and SPEAK.exe open the hosted page without `?fresh=1`, so the copy `sw.js` kept answers at once. With `fresh=1` the page and every script went to the network first and waited up to 3 s each (`SLOW_MS`) before the kept copy answered, and one of GitHub Pages' four addresses (185.199.111.153) never answers from Tom's ISP, so STATUS took 6 s to draw. New code still arrives: `sw.js` refreshes kept copies in the background, `mobile.js` reopens an untouched page onto new code, and STATUS reloads itself onto a newer version when idle. Measured launch to page loaded: 0.6 to 0.7 s, was about 6 s.
