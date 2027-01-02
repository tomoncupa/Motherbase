# MOTHERBASE

The master brief. Every app in this repo obeys it. App-specific briefs sit inside
their own folder, govern that folder only, and may add rules but never contradict
these. `arc/CLAUDE.md` is one, and it is the model for the rest.

**`DOCTRINE.md` sits beside this file.** This one says what the suite *is* —
the data model, the constraints, the things that must never break. That one says
what each app is *for*, and what good means inside it. A change can obey every
rule here and still be wrong, because it made an app worse at its one job.

Read `DOCTRINE.md` before building a feature. Read this before touching data.

**How anything looks and behaves: tom-context `DESIGN.md`.** Its section 8 is
Apple's Human Interface Guidelines as they apply here, on every platform,
Windows included (Tom, 2026-12-29: "Let Apple be the guiding"). Tom's own
rules win where the two differ. Before designing a feature, look on GitHub at
how others built it, and say which projects it drew on.

## What this is

A suite of small, single-file apps that share one brain. Each one opens on its
own, works with no connection and no account, and is one file you can upload. All
of them draw from `/shared`: the same store, the same themes, the same sounds, the
same dialogs, the same import and export.

**The shared drawer is the product. The apps are windows onto it.**

**Hosted first.** Tom, 2026-09-23. The suite is opened from its address,
`tomoncupa.github.io/Motherbase/`, on the phone and on the PC, and the desktop
programs open that address too. Each person signs in with Google and gets
their own space; LIVE SYNC (`CLOUD.md`) keeps every device they sign in on as
one store. The Google Sheet is an optional backup beside it. Every tap still
saves on the device first, so nothing waits on the network or the sign-in.
The folder copy is for building and testing, not for living in.

**Clients sync their own profile, never Tom's.** A client's live sync reaches
only their own space. What Tom sees of a client arrives by a SEND TO COACH
button the client presses, or, once they have said yes to it in TRAIN, by
itself when a session ends (Tom, 2026-12-30). Never without that yes.

---

## How to work with Tom

`how-we-work.md` (loaded in every session) governs: before building, ask what
you need to understand what he wants, then build without asking permission
(Tom, 2026-12-29). One word this repo adds:
**clients** are the people who get the client build (`tools/build-client.py`),
not the coaching clients WEALTH and COACH track. Say which wherever it could be
either.

**Two addresses, never mixed.** Tom, 2026-10-06: `tomoncupa.github.io/Motherbase/`
is Tom's alone, always. `tomoncupa.github.io/Mainmenu-client/` is for everyone
who is not Tom. A link written for anyone else, in a message, a guide or a
brief, uses the client address.

---

## Hard constraints

Do not break these. If a job seems to need one changed, that is a question to
put to Tom before the build starts, along with the others.

1. **Vanilla JavaScript only.** No framework, no TypeScript, no bundler, no build
   step, no `npm install`. A file he uploads is the file that runs.
   **One exception, and Tom approved it on 2026-09-16:** `desktop/` holds a
   compiled Windows launcher. It is not part of an app and no app depends on
   it. STATUS is still one HTML file that opens from a folder, and editing
   STATUS never rebuilds anything.
   **And native programs for his PC:** Tom, 2026-12-24, chose "Everything,
   apps included" to go native there. Those are compiled C# in `desktop/`,
   built by the compiler inside Windows (`NATIVE.md`). The web apps stay as
   they are for the phone and clients, and still have no build step. Nothing
   else in the repo may be compiled without asking.
2. **One HTML file per app**, plus the shared files it loads from `/shared`.
3. **Plain `<script src>` for shared files, never ES modules.** Modules do not load
   from `file://`, and opening a file straight from a folder has to keep working.
4. **External dependencies are CDN-only and must degrade.** SheetJS for
   spreadsheets, Google Fonts for type, Firebase for LIVE SYNC. If any fails to
   load, the app still works: export falls back to CSV, fonts fall back to
   system stacks, and sync waits for the next open while every save stays on
   the device. Never add a
   dependency the app cannot run without.
5. **Offline first.** Every tap saves locally and instantly. Nothing in the logging
   loop may require a network, an account or a login.
   **This covered everything after the page was open, and nothing before it.**
   Both Tom and his clients open the suite from an address rather than a
   folder, so until 2026-09-16 every open needed a connection just to fetch
   the page, and with no signal they got a blank screen. `sw.js` fixes that.
   A change that stops a page opening with no signal breaks this rule as
   surely as one that puts a login in front of a tick.
6. **Storage goes through the store.** Never call `localStorage` directly from app
   code. `shared/records.js` is the only door.
7. **Rows, never one blob.** See below. This is the rule that has already killed
   one of his systems.
8. **No hex colours in app CSS.** Use the tokens. A hex code is a theme that works
   in exactly one skin.
9. **No raw sizes in app CSS either.** Spacing, type, corners, shadows and
   durations are all tokens, on scales where no two steps are within about 25%
   of each other. `shared/STANDARDS.md` says why.
10. **Know which device an app is for.** Set by Tom on 2026-08-22, and it
   replaces the old "phone first, and literally" rule that applied to
   everything.

   **TRAIN is a phone app, and STATUS is built like one.** They are used
   standing up, one-handed, at the gym or in a kitchen. Every control is at
   least a 44px target, nothing important hides behind hover, panels come up
   from the bottom, and the back gesture closes what is open rather than
   leaving the app. `shared/STANDARDS.md` is binding on these two and
   `_template/index.html` is the working example.

   **STATUS, QUESTS and CHECK IN are for everywhere.** Tom, 2026-09-14. Built to the
   phone rules, because those are the harder ones, and also good at a desk.
   Not just "does not break" there.

   **Everything else is a desktop app**: the home screen, ARC, BLOCK, FORM,
   FOODDÉX, LOG, CAL, WEALTH, STYLE and FORGE. LOG has a separate phone view
   (Tom, 2026-12-29), built to the phone rules.

   **ARC, BLOCK and STYLE are desktop only.** Tom, 2026-09-14: they are not
   meant to work on a phone. FORGE, built 2026-09-24 to work like BLOCK, is
   desktop only too, and so is TOOLS, `loadout/` (Tom, 2026-11-24), and REVIEW, `review/`, is desktop with a lighter phone view (Tom, 2026-12-11). Do not spend work making them stack or fit a
   thumb, and a phone-width failure in one of them is not a bug. They are used sitting down, with a mouse, to plan,
   build, review and compare. Hover is allowed, density can be tighter, dialogs
   may sit in the middle of the screen rather than rising from the bottom, and
   a layout may assume a wide window.

   Apart from those three, neither kind may break on the other. A desktop app on a phone should stack
   and stay usable; a phone app on a desktop should not stretch to nonsense. The
   44px target and the safe-area insets stay everywhere, because they cost
   nothing on a mouse and they are the difference between usable and not on a
   thumb.

---

## Layout

```
CLAUDE.md          this file: rules, data model, one line per app
DOCTRINE.md        what each app is FOR. Read before building a feature
LAYOUT.md          the long version of this list, with the why of each file
HOME.md            the home screen's history. Read before touching index.html
REVIEW.md          the suite reviewed 2026-09-15, ranked proposals
HOWTO.md           how Tom adds an app or a theme
CLOUD.md           LIVE SYNC, Firebase beside the Google sheet
NATIVE.md          reading and writing rows from a Windows program with no browser
RECEIPTS.md        the receipt pipe: phone photo to spending row, read on the PC
ONBOARDING.md      how a client gets the suite
index.html         the home screen
_review.html       the review every client push must pass
sw.js              the offline cache. `?nosw=1` turns it off
shared/            the foundation. Its own brief holds the debt and findings
desktop/           STATUS.exe, Main Menu.exe and the Setup clients install. README.md
                   native/ is the windows with no browser in them, and what they stand on
tools/             build-client.py and helpers. Not build steps
.github/workflows/ status-push.yml: GitHub runs tools/push-send.js, STATUS's push check (CLOUD.md)
_template/         the starter app to copy
updates/           what each session changed and why, a timestamped file each
<app>/index.html   one app per folder; <app>/CLAUDE.md is that app's brief
```

**Phone or desktop:** `train/` and `flow/` are phone apps. `status/`, `quest/`, `checkin/`, `system/`, `speak/` and `kitchen/` are for
everywhere. Every other app, including the home screen and `wealth/`, is a
desktop app. See hard constraint 10. What each one is for, in Tom's words, is
the table at the top of "The apps" in `DOCTRINE.md`.
`portion/` was called both for a day and Tom settled it as desktop on
2026-09-06: it is desk work, not kitchen work. It lays out in three columns
past 1300px, two past 900px and one below that, and it keeps the 44px targets
and the safe areas because those cost nothing on a mouse.

One folder per app. The home page is `index.html` at the root. `.nojekyll` sits at
the root so GitHub Pages does not eat underscore folders.

**Deploy is a copy.** The folder as it stands is the deployable artifact: copy it to
`tomoncupa.github.io`, or open `index.html` straight from disk. No build, no step
in between. Anything that breaks opening from a folder breaks the product.

### The shared foundation

| File | Job |
|---|---|
| `records.js` | The store. Rows, merging, subscriptions. The one file to be careful with. |
| `day.js` | One definition of "today" for the whole suite. |
| `chart.js` | Every chart. Answer first (`Chart.header`), drawn at the box's real size (`Chart.mount`), latest value marked, one bar lit, drag to explore (`c.scrub`), pies with a key and ranked shares for part of a whole, rings, sparklines and legends. Theme tokens only. |
| `flow.js` | A day planned as branches, since 2026-11-17: BLOCK's Flow tab draws and edits it, HOME's FLOW card and STATUS's widget follow it, all through this one file. Where he is, the ways out, a pick (a tick for a green box and a STATUS entry), times from arrow gaps, the floor and the sleep suggestion. |
| `strip.js` | What STATUS's desktop strip says and does, since 2026-12-29: the last line, what Play is, what the clock counts from, where he is in his flow. STATUS and the native strip (`desktop/native/`) both ask it. No drawing and no document, so it runs in both. |
| `check.js` | The status check, the week look-back, desk time and the overlay's settings, since 2026-12-29: when one is due, what it asks, what SAVE writes. STATUS and the native desk (`desktop/native/Desk.cs`) both ask it, so they cannot disagree. No drawing and no document. |
| `body.js` | The body map, `Body`, since 2026-12-30: which muscles his sets worked, how far back each is, and the figure's shapes. HOME's BODY HEATMAP and the native Main Menu both ask it. No drawing and no document. |
| `cards.js` | What eleven HOME cards say and what a press on them writes, since 2026-12-30: TODAY kept short, NEXT 3 TASKS, THIS WEEK kept short, EAT, ELEMENT DOSES, WORK DONE, LOG WEEK, CAL, CONSISTENCY and WEIGHT (BODY HEATMAP is `body.js`), and how the 3440 board starts. HOME and the native Main Menu (`desktop/native`) both ask it: change what one says here, how it looks in each. `Cards.act` is the one door for a press. No drawing and no document. |
| `element.js` | ELEMENT's sums, `ElementPlan`, since 2026-12-30: the day's plan in grams and what STATUS is told. ELEMENT, HOME's two drink cards and the native Main Menu ask it. No drawing and no document. |
| `food.js` | A food's servings, and the guess for one typed or photographed with no numbers, since 2026-12-29: what Claude is asked, what its answer writes, the learned correction. STATUS and the native desk (`desktop/native/Chores.cs`) both ask it. No drawing and no document. |
| `dose.js` | One answer to "how much of this was taken, and when", since 2026-10-30. A dose is a STATUS reading, the food behind a measure, a journal line or a BLOCK tick, as a HOME HALF-LIFE tracker (`lifeos.halflife.<id>`) says. `Dose.all(x)` and `Dose.day(x, date)` run the same rule; HOME's HALF-LIFE card and STATUS's `entries()` both ask it, so the two screens cannot disagree. Anything else that shows a dose asks it too. |
| `fit.js` | A day fitted to real life, since 2026-12-30: when he got up (his first Up entry, `Fit.wake`), what is planned (`Fit.plans`), and a routine or a whole published plan timed around both (`Fit.lane`, `Fit.plan`). BLOCK draws with it; anything else reads the day's plan with `Fit.plan(day)`, never `Rec.get('plan', ...)`. No drawing and no document. |
| `grade.js` | One answer to "what letter is this day", since 2026-11-03. Every pillar's ladder, the average of the letters, read from STATUS's settings. STATUS's Today and HOME's DAY PLAN card both ask `Grade.day`, so they cannot disagree. A grading rule changes here, never in an app. |
| `tasks.js` | A long todo list made workable, since 2026-12-19: which daily quests his own data ticks (`Tasks.run`), the Someday shelf, the five offered back each Sunday, the three for a day, the one main quest step a day (`Tasks.step`, 2027-01-01), Todoist's sections and subtasks. QUESTS, BLOCK, STATUS and HOME ask it. Its sibling rules, a daily todo is never late (`dueNow`) and Claude's tasks for SPEAK stay out of his lists (`fed`), are in `journal.js`. |
| `e1rm.js` | One estimated 1RM, since 2026-11-18: Brzycki, reps in reserve added, reps counted at most 12. TRAIN, HOME, COACH and the goals all ask `E1RM.calc`, so 100 x 5 reads 112.5 everywhere. |
| `muscle-key.js` | One muscle key, since 2026-11-18: each of the 27 muscles with its FMA ID, HOME body-map part, Automagic group and AnaTOMy ids. HOME's body map reads it. |
| `journal.js` | The bullet system. `Journal.add` is the one way to write a new line, since 2026-09-18: STATUS, LOG, QUESTS, the home screen's DOING box and the status check all call it, so every line carries when it was written. `moveTo` sends a todo to any day and `moveToTomorrow` is that with one date filled in; the menu carries both, so LOG and QUESTS got it without being edited. One journal line: its kinds, which day it shows on, the time typed into it, how it is drawn (mark, words, then "7:00pm - 7:31pm"), time order by its start, ticking, Move to tomorrow, Cancel it, and a repeat's next round. STATUS names the `note` shape and wins any disagreement; STATUS, LOG, QUESTS and the home screen all read this, so a todo bullet looks and behaves the same in each. |
| `quests.js` | What QUESTS says and does, since 2026-12-30: reading a typed line (`Quests.parse`), the views and their groups, the counts, the small line under a todo, writing one. `quest/index.html` and Main Menu.exe draw it: a row (`rowOf`), a task whole (`full`, `factsOf`), which groups are shut (`flip`). No drawing and no document. |
| `log.js` | What LOG says and writes, `LogBook`, since 2026-12-30: the views and columns, which day a line stands on, the dates and week groups, the summaries, contexts, the Calendar's days and every save. `log/index.html` draws it, and Main Menu.exe will. A write that cannot be made hands back `{error}`. No drawing and no document. |
| `block.js` | What BLOCK says and does, `BlockBook`, since 2026-12-30: the board (`S`) built from its rows and saved back, a date's times, ticks, streak and rules, Every and Habits, every right-click menu as a list, the published plan, and what the Day view reads (`laneSay`, `blockSay`, `binSay`, `footSay`). `BlockBook.ui` is what it asks whoever draws to do: draw, ask for words, sound, Google's events. `block/index.html` and Main Menu.exe draw it. No drawing and no document. |
| `cal.js` | What can stand on a calendar day and what does, `CalBook`, since 2026-12-31: the layers he picks from, contexts and training blocks in rows, goal dates and figures, BLOCK's day as coloured pieces. CAL, HOME's CAL card and the native Main Menu ask it. No drawing and no document. |
| `coach.js` | What COACH says and does, `CoachBook`, since 2026-12-31: the clients, the box, their WEALTH twins, a client's file taken in, nothing lost, the week, sessions, strength, blocks, check-ins, programs and sends. `CoachBook.ui` is what it asks whoever draws to do. `coach/index.html` and Main Menu.exe draw it. No drawing and no document. |
| `train.js` | What TRAIN knows and decides, `TRAIN`, since 2027-01-02: units, the index of his sets, groups and the starter list, records, comments, muscles, blocks, last time, setups and versions, routines, the coach's file. `train/index.html` draws it and adds its screens to the same object; an iPhone app will too. No drawing and no document. |
| `status.js` | What STATUS says and writes, `StatusBook`, since 2026-12-30: the measures and readings, Today's big number and tiles, what logging one asks, a day's letter and its working, the rank over a stretch, the TDEE estimate (`TD`, `WM`), the journal's lines and every save of one. `status/index.html` draws it, and Main Menu.exe will. A write that cannot be made hands back `{error}`. No drawing and no document. |
| `todoist.js` | The Todoist sync, `TodoistSync`, since 2026-11-16 (from QUESTS): open Todoist tasks in as `td-<id>` todos, ticks, dates and deletes back. QUESTS and STATUS both call `TodoistSync.start`, so it runs wherever STATUS is open; `quest/CLAUDE.md`, Todoist sync, has the rules. |
| `skins.js` + `skins.json` | Themes, and the colour layer on top of them. |
| `sound.js` | Sound themes and instruments, synthesised, no audio files. |
| `mobile.js` | The touch layer. Sheets, swipes, safe areas, keyboard, back stack, haptics. |
| `motion.js` | What moves, since 2026-12-29: a new tab's screen rises, rows slide to their new places, a pressed tick box pops, a failure shakes. Every app gets it through `mobile.js`, which fetches it after load; it wakes on a press and nothing runs at rest. Off with Motion in Settings, Reduce Motion, or a theme with no tempo. |
| `ui.js` | Snackbars, dialogs, confirms, menus, switches, the mini calendar on every date box, and the standard Settings panel. Since 2026-09-17 a box holding a NUMBER comes up selected and a box holding WORDS keeps its caret at the end — `UI.isNumberBox` reads that off the box, `focusSoon` obeys it, and a document-wide `focusin` covers every field in every app including ones written before it existed. An amount is retyped; a note half written must not be wiped. `data-keep-caret` opts out. `UI.commitFocused` blurs whatever is focused, and it runs by itself on `pagehide` and when the document goes hidden, so a field that commits on BLUR has committed before the page can go — that is half of why a BLOCK edit no longer dies on a refresh. `UI.amount(text, unit)` reads a number in whatever unit it was typed in and converts it into the one the box stores: 1000mg into a gram box is 1. Mass and volume are kept apart on purpose, since grams into millilitres is a density question. |
| `io.js` | Per-app backup, restore, and the readable spreadsheet export. Since 2026-09-17 the Apps Script (v5) can also write a Google Calendar: an app that declares `calendar()` in its register has its events carried on the same push as its rows, into a calendar named `IO.CAL_NAME` and nothing else, off until `IO.mirror.set({cal:1})`. The script must contain no `||` — it is copied by hand through a text box and that is one of the things the trip loses, and `_smoke.html` fails on it. And the Share picture panel, `IO.share`: a card as a 1080 x 1920 story picture, kept clear of the story's own buttons, with Transparent, Translucent or Opaque and Big, Medium or Small remembered per app, and one SHARE. STATUS and TRAIN use it. |
| `import.js` | Bringing in a spreadsheet the suite did not write: ticks from a month grid, weigh-ins, foods and money out, read by shape. Never overwrites, never reads a formula as a record, one batch, one undo. |
| `icons.js` | The icon master set. One drawing serves many buttons. |
| `health.js` | Answers "is my data okay" without a test suite. |
| `creatures.js` | The Pokémon a person is shown as, drawn from shapes on a canvas, since 2026-09-22. CHECK IN's picker and COACH's box both draw from it, so a client is the same creature in both. An old animal pick maps to a Pokémon. Writes colours down, like notice.js, because the creature is art. |
| `range.js` | A training history as a woodblock print, since 2026-09-22; rebuilt as 0.2.0 on 2026-09-25, one picture since 0.3.0 on 2026-09-26. Every training block a mountain, taller for more volume a week; a month outside a block a hill; every session a tree standing on the mountain over its day, taller for more sets, blossoming on a record day. No base switch; a PRINT switch (FUJI, INK, DUSK) says how it is drawn and the caller keeps it. Drawn in 1024px tiles, only near the screen. TRAIN's Profile and COACH draw it. `Range.fromRows` builds it from TRAIN-shaped rows and counts what Profile counts (comment warmups out). Writes colours down for the same reason. |
| `notice.js` | The status window LOOK and, since 2026-09-25, NOTICE's ENGINE: `Notice.parse` (text in), `Notice.draw` (the window, 1080 wide), `Notice.compose` (on a story or post). NOTICE and SHEET both draw with it; NOTICE keeps its made-up rewards and hands them in as `o.rewards`. The four palettes and the cut-corner shape. NOTICE strokes it on a canvas to make a picture, STATUS clips a real panel to it for the status check. The one place in the suite that carries hex colours on purpose, for the reason NOTICE always had: the window is the art, not the furniture, so a Hunter window is blue in every theme. Nothing here reaches an app's own chrome. |
| `report.js` | Each device's own note, added 2026-09-30: one `device` row per device (when it last opened anything, what live sync last did, every app version opened there, its last five uncaught errors and promise rejections). Fetched by `io.js` like `cloud.js`; `io.js` itself catches errors from its own first line until this arrives, so a page that dies while booting is still reported. DATA lists every device under LIVE SYNC (`IO.deviceRow`). Claude reads every device's row on the PC in the nightly backup file. Writes only what changed, never inside TRAIN on a client. The global is `DeviceReport`: WebKit already owns `Report`. |
| `phone.js` | What the iPhone sends, added 2026-11-16 (Tom: steps, location, screen time, "as automatic and as low friction as possible"). An iPhone Shortcut posts `{k, v}` to LIVE SYNC's `phone/<code>` inbox with no sign-in; this file, in any signed-in top page, claims each parcel by a deleting transaction and writes rows: steps and sleep as STATUS `ev` readings marked `src: 'phone'` (the phone's figure replaces the whole day's readings, typed ones too, Tom 2026-12-03), `pplace` and `papp`. Settings, DATA, LIVE SYNC, YOUR IPHONE makes the code. Fetched by `io.js` after `cloud.js`. Screen Time and Safari history cannot leave an iPhone; `CLOUD.md`, Your iPhone, has the Shortcut and the database rule. |
| `cloud.js` | LIVE SYNC: Firebase beside the sheet, added 2026-09-20. One row per row at `/u/<uid>/rows/<id>`, pushed on change and listened for by `updated_at`, merged through `Rec.merge` like anything else. Fetched by `io.js` rather than by a tag in every app, the way `mobile.js` fetches `sw.js`, so no app was edited. Only the TOP document connects, because `records.js` already shares merged rows across the origin and fourteen frames would be fourteen connections. A row over 64KB is skipped AND THE BOUNDARY STILL PASSES IT, or one photo would jam every sync after it. Does nothing until a config is pasted. See `CLOUD.md`. |
| `demo.js` | The DEMO, added 2026-09-30: any address with `?demo=1` opens the suite on a made-up person (Jamie Cruz, a coach: sixteen weeks of TRAIN, STATUS, KITCHEN, CHECK IN, BLOCK, QUESTS, LOG, six made-up COACH clients and WEALTH), made fresh each day from a fixed seed. The switch is the top of `skins.js`, which loads first everywhere: for that browser tab it gives localStorage, IndexedDB, the BroadcastChannel and the storage event an `mbdemo:` namespace of their own (every key in the tab's sessionStorage and no IndexedDB for the store, never Tom's fast half or its quota; closing the tab ends it), and `io.js` fetches no `cloud.js` or `report.js` and switches the sheet off. A gold DEMO tab on the right edge; LEAVE DEMO (or `?demo=0`) wipes all of it and opens the real suite. Fetched only in the demo. |
| `claude.js` | The CLAUDE panel, added 2026-10-04 (Tom: "A and B", ask about his data and log by talking). Main Menu.exe injects it on every suite page (`desktop/ClaudeBridge.cs`); anywhere else it does nothing. The window runs the bundled claude.exe on his subscription (Sonnet, Read/Grep/Glob only) in `%LOCALAPPDATA%\Motherbase\claude`, never the repo, against a copy of every row; the page applies the writes Claude returns, each with Undo. The conversation lives in the window, so it follows him between apps. |
| `nutrients.js` | The full nutrient list a food can carry beyond the eight, added 2026-09-22: fibre, sugar, the fats, EPA and DHA, cholesterol, eleven minerals and the vitamins, thirty-one in all. One list, three readers: FOODDÉX fills them from its USDA lookup (found by the USDA's printed NAME and unit, never its numeric id, and International Units skipped), STATUS gives each one a column on the sheet's Food tab, and ELEMENT reads its five off the food. They live on `food.base` beside the eight. A blank is "not known", never zero. |
| `boot.js` | The start screen, added 2026-10-04: a System window, INITIALIZING SYSTEM, the page's name decoding, a log of real facts and a bar of four real stages (PAGE, THEME, STORE, DRAWN). Opted into by one tag straight after `skins.js` in the head; the home screen and the phone apps carry it. Plays once per tab or app launch, top document only, and leaves one frame after the last stage, so it only covers load time and never adds to it. Four seconds at most; a tap ends it. If its own code throws, a catch takes it off at once, and a hard stop at 5.5 s takes it off if its loop never runs, so it can never sit over an app. `?boot=1` forces it, `?boot=0` never. |
| `_smoke.html` | 439 checks over all of the above. Run it after touching any of them. |
| `THEMING.md` | **How an app obeys STYLE.** Every token, what an app may never do, and how to prove it obeyed. Binding. |
| `STANDARDS.md` | How the apps feel on a phone. Binding, and written in plain language. Rule 14 is the typing-cursor rule: a screen you came to type into opens with the keyboard up, via `UI.focusSoon`. |

---

## The data model

Everything persists as independently addressable rows. Never as one blob.

```
{ id, user_id, type, date, key, payload, updated_at, deleted }
```

- `id` is derived from user, type, date and key, so the same fact written twice is
  the same row and a merge is a comparison rather than a guess.
- `date` is `YYYY-MM-DD`, or `null` for anything not tied to a day.
- `updated_at` decides conflicts. **The newer write wins, per row.**
- `deleted` is a tombstone. Rows are never removed, or a deletion cannot travel.
- `user_id` is on every row, and it stays `local` even with accounts. The
  account lives in the sync path (`/u/<uid>/rows`), not the row: changing it
  would give every row a new id and duplicate the whole history.
- One row per field per day. Finer is theatre. Coarser is a blob.

Storage is one entry per row, so rows are addressable in storage and not only in
the API. Two halves, since 2026-08-27: `localStorage` is the fast half, read
synchronously at boot so the first paint needs no waiting, and holds any row
under 64KB. **IndexedDB is the big half**, written always and read straight
after boot. A row past the ceiling — a photographed label, a pasted image on an
ARC node — lives only there and arrives a few milliseconds later, merged in by
`updated_at` like any other row.

That is what `Rec.ready()` is for. **An app that draws from the store on load
must redraw when it lands**, or a big row will be missing from its first paint.
STATUS, TRAIN and ARC all wait on it.

**TRAIN's sets are kept out of the open** (2026-09-30, `records.js`, KEPT
OUT). `set` is the one LAZY type: no page reads it at boot. It is read from
IndexedDB the first time anything touches it (a read, an export,
`Rec.need('set')`, or `Rec.declare` naming it, which TRAIN does), and a touch
before `Rec.ready` makes ready wait for it, so an app that reads sets while
it boots still has them by ready. A later touch gets what is in memory and an
announcement when the rest lands. **Anything that must see every row waits
on `Rec.need()` first**: a backup, a restore, the sheet sync, live sync, the
nightly backup and `_review.html` already do. New sets are still written to
both halves and moved out of localStorage once IndexedDB holds them.
`Rec.missed()` counts reads that found a kept-out type not in yet; the home
screen uses it to say Loading rather than "0 sets".

**TRAIN opens on its last 90 days of sets** (2026-12-31, `MB_FIRST`): the
older ones land behind the screen. Until `Rec.windowOf('set')` is '', a read
of sets there is only those days. `shared/CLAUDE.md` has the rules.

**A page can name what its open reads** (2026-12-29, `MB_READS`,
`shared/CLAUDE.md`). STATUS does, so another app's rows cannot slow it down.
A new type STATUS shows goes on the list at the top of its file.

**Waiting and redrawing are not the same thing, and the difference is a blank
screen.** An app that puts its FIRST paint behind `Rec.ready` shows nothing at
all until the store answers, and the store can take minutes or never — see
"Foundation, found and not acted on", item 1. Paint what localStorage already
handed you, then redraw when the big half arrives. PORTION does it that way.

**Why this is non-negotiable:** SystemOS, a predecessor, synced one large JSON blob
with last-write-wins and lost data silently across devices. A Motherbase Excel life
OS failed before that at about 30% capture rate. Do not repeat either.

### Ownership

An app may read any type. It writes only the types it owns.

| Type | Owner | Key | Payload |
|---|---|---|---|
| `setting` | any app, namespaced `appid.name` | setting name | `{v}` |
| `activity` | the shared vocabulary | slug of the name | `{name, cat, dur, color}` |
| `tick` | **shared, every app may write** | activity id | `{src, qty}` |
| `lane` `item` `routine` | block | | `lane.color` is the colour he picked for a routine, '' or missing when none; the published plan carries each routine's as `blocks[].lcolor` |
| `rhythm` | **block** | rhythm id | `{kind, name, color, n, unit, from, times, per, made, act}` — a Block on BLOCK's Every tab (`kind: 'every'`, every `n` days, weeks or months, first due `from`) or Habits tab (`kind: 'anytime'`, `times` each `per`: `week` (none is a week), `fortnight` or `month`; `made` the day it was made; `act` a block's tick id when tracked from a block, which it then ticks instead of its name). What got done is ordinary `tick` rows under the slug of the name, with no routine |
| `shift` | **block**; **cal** writes a routine's when it is dragged there | routine id, or `b\|<block id>`, or `day`, dated | `{start}` for a routine, `{at, dur}` for a block: its time on that date only. `day` `{vid}` is the type of day picked for the date, written through `Fit.setDay` by BLOCK and **status**'s first check. `Fit.plan` reads a routine's over the published plan |
| `blockday` | **block** | `''`, dated | `{t, d, s}` — what that date asked for, what got ticked, and what was not needed, each a block's name and routine. One row a date since 2026-12-30; before that one setting, `block.log`, still read for a date with no row |
| `plan` | **block** | `routine`, dated; `day\|<day id>`, undated | a date's published plan, read with `Fit.plan(date)`; and each of BLOCK's days with its blocks, what `Fit.plan` turns to when another day is picked with BLOCK closed |
| `note` | **status** names the shape; a todo may also carry `tags`, QUESTS's labels, as a list of slugs; **log** and **quest** write it too, and **arc** writes a todo per skill in training and per review due, `src: 'arc'`; **wealth** writes one per bill coming up, `src: 'wealth'`, never for a loan; **loadout** writes a repeating todo per tool being tried, key `lo-<tool>-<start>`, `src: 'loadout'`, `lo: {tool}`; **log** may set `pri` on any line and `cal: 1` on one shown on its Calendar | line id | one journal line: a todo, an entry, an event or an idea. A todo may carry `due`, `pri`, `proj` and `rep` from QUESTS; see `quest/CLAUDE.md`. Since 2026-12-31 also `up` (the task it is a subtask of, when made here), `desc` (notes written here, until Todoist has them), `pos` and `dpos` (put in order by hand), `toTd` and `repTd` (the Todoist sync). Since 2026-12-19 also `auto` (what ticks a repeat), `proof` (what ticked it), `pick` (the day he picked it for), `some`, `seen` and `asked` (the Someday shelf), `sec` (a section set here) and `stage` (`doing`). Since 2027-01-02 `here: 'status'`, a todo made in STATUS, which STATUS always shows. Any line may carry `link`, a web address or a suite address (`mb:status/check`) its words open (`shared/ui.js`, GO, 2026-10-26) |
| `field` | **status**; **quest** makes one for a main quest's own number, key `q-<slug>`, `src: 'quest'` | field id | the definition of a tracked measure |
| `ev` | **status**; **checkin** writes `weight` too, the way STATUS's `evAdd` does | field id | `{e:[{t,v}]}` — one row per field per day |
| `cfield` | **checkin** | field id | `{label, kind, unit, ord, on}` — what a check-in asks. `kind` is `photo`, `number`, `scale` (1 to 5) or `text`. A default is shown until changed; a row wins over its default |
| `cval` | **checkin** | field id, dated; a client's is `pid\|id` | `{v}` — one answer on one check-in day. A client's weight is `pid\|weight` |
| `cphoto` | **checkin** | a pose id (`front`, or a pose added with one tap), dated; a client's is `pid\|pose` | `{img, w, h, t, cam, src, lum, tilt, match, zoom, still, full}` (`still` 1 the phone's own photo, 0 a video frame; `full` `{w, h, kb, out}` the full-size file is kept on this device, `Rec.files`, never synced or backed up, `out` when it was last saved or shared) — a JPEG at 1920px on its long edge. Big, so it lives in IndexedDB |
| `cmark` | **checkin** | the same key as its photo; undated for a goal | `{pts, guess, lm, by, found}` — the dots on one photo. Kept off `cphoto`, so moving a dot never rewrites a picture. `by: 'checked'` is never re-measured |
| `cref` | **checkin** | `goal:pose`, `setup`, or `pid\|goal:pose` | a goal photo, or where the phone stands. Shaped like `cphoto` |
| `cperson` | **checkin** | client id | `{name, animal, unit, fields, seen}` — a client whose check-in file was opened. Their rows carry the id in front of the key |
| `checkin` | **checkin** | `''`, dated | `{sent}` — when that day's check-in was sent to a coach |
| `screen` | **status**, only inside STATUS.exe | the program's file name, lowercase, no `.exe`, dated | `{app, s}` — seconds that program was in front while he was at the PC (keyboard or mouse touched in the last 2 minutes). Never a window title |
| `deskon` | **status**, only inside STATUS.exe | `''`, dated | `{on: [[from, to], ...]}` — minutes of the day he was at the PC, breaks under 10 minutes joined. When he left the desk at night is read from these |
| `day` | **status**; **log** writes `note`, the day's summary (always shown; "the dayline" is LOG's mood, energy and caffeine graph, hidden since 2026-12-30), and `why`, what made the difference | `''` | `{note, why, rest}` |
| `food` | **status** names the shape; **portion** writes it too | food id | the label as printed, plus your own servings. `base` may also carry any key in `shared/nutrients.js`, and every writer MERGES into `base` rather than rebuilding it: STATUS's food editor rebuilt it until 2026-09-22 and would have wiped all of them on one Update; **kitchen** adds a food typed in it, named off a receipt or read off a label, a 1 piece serving, and recipes (`recipe`) |
| `meal` | **status** | timestamp id | one logged serving, numbers frozen in; **kitchen** writes one per planned food marked eaten, key `kitchen-<plan key>`, `src: 'kitchen'` |
| `spend` | **status**; **kitchen** and **receipts** write one per slip saved, `via: 'receipt'`, never one already logged | timestamp id | `{amt, acct, note, t}` |
| `acct` | **status** | account id | `{name, order}` |
| `shot` | **status** | photo id | a shrunk photo of a label or receipt |
| `habit` | quest, later | | a todolist, once STATUS took the measurements |
| `project` | **quest**; **arc** makes one named after a skill tree's map | slug of the hashtag | `{name, slot, ord, aim}` — a Todoist project. `slot` is a theme colour slot, never a hex; `aim` the goal it serves |
| `chapter` | **the shared layer** (`shared/chapter.js`); QUESTS's New chapter writes it | id, undated | `{name, start, from:{app: date or 'all'}, t}` — where each app counts from in this chapter. Nothing before it is deleted |
| `aim` | **quest** | id, undated | `{text, tag, h, why, made, by, state, doneOn, ord, log}` — one goal on QUESTS's Goals screen: `h` is `1m` `3m` `6m` `1y` `5y` `10y`, `cp` the checkpoints `[{d, text}]`, `tag` the name typed after `^` on a todo (which then carries `aim`, the key), `state` `''`, `done` or `dropped`, `log` the check-ins `[{d, text}]`. Not `goal`, which is TRAIN's. See `quest/CLAUDE.md`, Goals ; `src` what feeds it and `woop` `{outcome, obstacle, if, then, odds, oddsWs, pic}` (`shared/goals.js`) |
| `wrun` | **quest**; **home** writes `cue`, ROOM writes `kept` through the inbox (merged, never replaced) | the aim key, dated | `{ran, cue, kept, t}` — one day of a goal's WOOP: the run-through done, the time its if-moment was planned for (also the todo `woop-<aim>-<day>`, src `woop`), and KEPT IT 1 or NOT TODAY 0. Kept days are counted by `Goals.kept` |
| `pnum` | **OUTER HEAVEN** through the inbox (`posts`); **quest** when typed (`members`, `revenue`) | the number's name, dated | `{v, src}` — one work number on one day: posts that day, Skool members then, revenue in that day. Read by `Goals` for Work numbers goals |
| `excat` | **train** | category id | `{name, slot, ord}` — a muscle group. `slot` is a theme colour slot, never a hex |
| `exercise` | **train** | exercise id | `{name, cat, kind, inc, rest, unit, fav, note, graph, also, gdef, setup, bar, wu, assist}` — `setup` is the setup fields he names for it, each a toggle or a setting; `bar` 1 or 0 overrides reading a barbell lift off the name; `assist` 1 or 0 overrides reading an assisted machine off the name (the weight is help, less is stronger); `wu` `kg` or `lb` is its own weight unit (`unit` is not, see `train/CLAUDE.md`); `mus` `{Muscle: share}` is what it trains when he has set it, read by every app through `shared/muscles.js` `Muscles.forLift` |
| `set` | **train** | timestamp id | one logged set, weight stored in kg with the unit it was typed in; `warm` a warmup marked by hand, `su` the setup it was done with, `at` when it was first ticked and `in` when first saved, in ms (never moved, see `train/CLAUDE.md`), `rir` reps in reserve (5 means five or more) and `q` set quality 1 to 4, both from the comment box. Warmups and split sets are also read from its comment, never stored |
| `session` | **train** | `''`, or `'2'` for a day's second session (its sets carry `sn: 2`, TRAIN 1.0.103) | `{start, end, note, from, order, name, vs}` — the day's timing and comment, the day it was copied from, its exercise order, its name, and a day picked to compare it with |
| `phase` | **train** | phase id | `{name, start, end}` — a training block. Not `block`: BLOCK is another app and has nothing to do with training beyond a tick. `end` is optional |
| `sgroup` | **train** | group id | a superset |
| `program` `progday` `progex` | **train** | | routines. Named around BLOCK's `routine` |
| `goal` | **train** | goal id | a training goal |
| `skin` | **style** | theme id | a saved or edited theme. A row whose id matches a factory theme in `skins.json` replaces it; deleting the row is the reset |
| `cat` `rule` `wtag` | **wealth** | | spending categories, the text rules that sort into them, and occasion tags |
| `mark` | **wealth** | `date\|spendKey` | `{cat, tag, big}` — what WEALTH thinks of one of STATUS's spends. Kept OFF the spend row on purpose |
| `count` | **wealth** | date + account id | `{bal}` — a counted balance. Kept off `acct` so STATUS cannot wipe it |
| `client` `paid` | **wealth**; **coach** writes `client` too | | a coaching client, and money that arrived. A `paid` with no client is a one-off. `cp` is the COACH card it is joined to; name and done follow whichever app changed them last |
| `sesh` | **wealth**; **coach** writes one per 1:1 logged there, key `k-<pid>` | date + id | `{client, src, pid}` — one session delivered. A client paid every N sessions is paid off a count, so the count has to be auditable |
| `pack` | **wealth** | date + id | `{client, n, price, note, parts, when}` — sessions sold before they happen, whole or in parts due as blocks of sessions start or end. Payments apply to packages oldest first, so partial payment needs no extra field |
| `bill` `debt` `pot` `move` | **wealth** | | recurring outgoings, what is owed, savings pots and movements into them |
| `recon` | **wealth** | a statement line's fingerprint | `{d, amt, acct, kind, spend, sdate, skip}` — this statement line has been dealt with. What makes re-importing the same file harmless |
| `xfer` | **wealth** | date + id | `{from, to, amt, note, t, stmt}` — his own money moving between two of his accounts. Recorded once even when both statements show it; changes both balances, never spending or income |
| `dose` | **mix** | slot id (`salt-pre`, `k-night`), dated | `{nut, mg, g, slot, t}` — one powder weighed out on one day. The row MIX subtracts from its own seven-day sodium base, so the salt it told him to add can never be read back as food he ate |
| `map` | **arc** | map id | `{title, view, snaps, order}` — a mind map, without its nodes |
| `node` | **arc** | `mapId\|nodeId` | one node. The addressable fact on a canvas, so moving one node writes one row |
| `link` | **arc** | `mapId\|linkId` | `{a, b, rel, ord}` — a connection that is not a parent link |
| `card` | **arc** | `mapId\|cardId` | `{q, a, node, made}` — one flashcard: the question, the answer, and the node the fact came from if there is one. ARC's Cards tab |
| `crev` | **arc** | `mapId\|cardId`, dated | `{g:[{t, g}]}` — every grade that card got that day, 1 again to 4 easy. When it comes back is replayed from these, SM-2 style, and never stored |
| `attempt` | **arc** | `mapId\|nodeId`, dated | `{hit, miss, t}` — one skill's hits and misses on one day. A ticked QUESTS todo ARC made for the skill and a met SPEAK take on the skill's drill count as hits too. Open, passed and review due are worked out from these, never stored on the node |
| `recap` | **log**; **status** writes `week` from the week look-back | `week`, `month`, `quarter` or `year`, dated on the period's first day | `{text, look}` — `text` what he wrote about that period, read for a week through `Journal.weekText`. `look` is only on a week STATUS's look-back saved: `{head, m, f, ok, why, fix, did}`, never copied into `text` |
| `cell` | **log** | column id (`done`), dated | `{text}` — one day's entry in one of LOG's text columns, such as "What got done today". Kept apart from `day.note` on purpose |
| `qlist` `qitem` | **log** | `qlist` its id; `qitem` `<list id>\|<item id>`; both undated | `qlist` `{name, ord, made}` — one quick list, tied to no day (no screen draws them since LOG 1.0.50; old rows stay in backups); `qitem` `{text, done, doneAt, ord, t}` — one item on it. Never a bullet and never counted |
| `period` | **log** | its id, undated | `{name, from, to, slot, t}` — a context (called a span until 2026-12-29) on LOG's Timeline: something that ran over several days (sick, an injury), `to` empty while still going, `slot` a chart colour slot 1 to 5 |
| `take` | **speak** | timestamp id, dated | `{drill, skill, style, dur, m, goals, pass, asr, cam, tx, prompt, tw, sh}` — one practice take (`tw` each word's time and sureness from SPEAK.exe's transcriber): every number the ear read, each goal as it stood with `got` and `ok`, and the transcript if there was one. The day's warm-up is one `take` with `drill: 'warm'` |
| `topic` | **speak** | id | `{text, kind}` — his own prompt: a topic, a story, or three bullets |
| `answer` | **speak** | the take's key, dated as the take | `{q, src, term, bracket, subj, text, words, dur, at}` — the answer bank (fitness, productivity, philosophy, behaviour change): one spoken answer to a FITNESS TOPIC question, its full transcript. Other work (Skool, content) reads it from the backup or the sheet |
| `ask` | **speak**; **OUTER HEAVEN** through the inbox (merged, and the note ticked) | the `Ask:` note's key, undated | `{q, kind, answer, optId, ranking, brackets, note, said, take, dest, context, onRecord, tdId, askedAt, answeredAt}` — Tom's answer to a question any producer asked through a Todoist `Ask:` task. Claude files it at `dest`; see `tom-context/fitness-knowledge-bank.md` |
| `splan` | **speak** | `''`, dated the practice day it read | `{n, met, top: {id, n}, head, cue, drills: [{id, why}], by, no, mark, at}` — the next day's plan made from that day's takes: by the numbers (`by: 'rules'`), then by Claude in SPEAK.exe (`by: 'claude'`). `no` the faults he marked wrong. TODAY shows the newest one from before today |
| `story` | **speak** | `st-<take key>-<n>` when Claude found it in a take, `st-<time>` when typed, undated | `{title, moment, line, src, from, fromKind, fromTitle, fromDate, at, gone, scan}` — one story from his own life: `moment` the five-second change in it, `line` a way in, `src` `found` or `tom`, `from` the take or `kpiece` it was found in (`fromKind` `ramble` or `post` for a piece). `gone` is Not a story. `st-<piece key>-scan` with `scan: 1` and no title only marks a RAMBLES piece or post as read. A telling is a take whose `p.story` is the key, never stored here |
| `smodel` | **speak** | timestamp id, undated | `{name, mime, dur, f0, at, data, pad}` — a clip he shadows: its sound and its pitch line (semitones, a tenth of a second each), padded past 64KB so it stays on the device like `tclip`. A take shadowed keeps both lines on `take.sh` |
| `speaker` | **speak** | id, undated | `{name, text, at}` — a speaker Tom compares his voice with: their pasted transcript |
| `draft` | **speak** | the take's key, dated as the take | `{take, prompt, tx, fmt, state, vers: [{text, by, ask, at}], cur}` — a take being refined into content, every version kept (12 at most). OUTER HEAVEN reads it from the nightly backup. See `speak/CLAUDE.md`, Possible content |
| `tclip` | **speak** | the take's key, dated as the take | `{mime, dur, data, pad}` — the take's sound, or picture and sound when the camera was on, padded past 64KB so it never syncs and stays on the device that made it. See `speak/CLAUDE.md` |
| `script` | **speak** | id, undated | `{title, text, at}` — a talk he writes, one line per thought, rehearsed through SPEAK's SCRIPT steps |
| `cset` `cex` `cphase` `csession` | **coach** | `pid\|` + the key the row had in the client's TRAIN; dated as it was | a client's set, exercise, block and day, exactly as their TRAIN wrote it, merged with its own updated_at so a second file only adds what is new |
| `cexcat` `csgroup` `cgoal` `cprogram` `cprogday` `cprogex` | **coach**; **train** writes all of these and the four above when opened as `train/index.html?client=<pid>` | the same | the rest of a client's TRAIN. That address points TRAIN's store at the client (the top of `train/index.html`), so COACH's LOG A SESSION is the real TRAIN on their rows. A set Tom logs there is keyed `pid\|k-...` and bills in WEALTH like one from the old quick logger |
| `cprog` | **coach** | `c-<pid>` for a client's first sets, an id for a library program | `{name, pid, days:[{name, ex:[{name, sets:[{kg, r}]}]}]}` — one row per program, because a program is written, sent and sold as one piece. Only the first set of each exercise is sent. On a `c-` row, `dl` is when it last went to the client's TRAIN and `got` `{sent, at}` their TRAIN's word that it is in. `cperson` gains `box` and `slot` from COACH, by patch |
| `ckeep` | **coach**; nothing ever deletes it | `cperson:<pid>` or `cex:<pid>\|<lift>`, undated | `{t, p, at}` — the last live payload of a COACH client or client lift and the stamp it came from. A client or lift deleted or blanked while their training still points at it is put back from here (`coach/CLAUDE.md`, Nothing lost) |
| `cprog` from FORGE | **forge** writes `f-<id>` (`src: 'forge'`), republished on every change, and a client's `c-<pid>` on SEND | the same | the flattened program: a day per week per day, each with `wk` and its plain `day` name; beside each exercise set one's load only (`r: null`), `n`, `reps` (a range), `bands`, `rir` (`0-3` when blank beside sets or reps, else absent; sets and reps may both be blank), `rest` in seconds, `note` and `catName` — Tom's Algrowrithm, see `forge/CLAUDE.md`. An open slot carries `name: ''` and `slot: {kind, pat, mus, label}`, and every entry `fk`, its plate key; a client's `c-` row also keeps `fills`, what was picked for each slot. COACH shows an `f-` row and never edits it |
| `fprog` | **forge** | program id | `{name, weeks, ord, cid}` — a program FORGE builds. `cid` is the COACH client whose tab it is in; none is LIBRARY |
| `ftag` | **forge** | exercise name, lowercase | `{name, pat, mus}` — an exercise's movement pattern and the muscles it works, FORGE's own so TRAIN's `exercise` is untouched. No tag: the pattern is guessed from the name and drawn with a "?" |
| `fday` | **forge** | `prog\|day id` | `{name, ord}` — one day, in every week of its program |
| `fex` | **forge** | `prog\|slot id` | `{day, name, cat, ord, n, r, kg, rir, rest, note, wk, slot, pat, mus, ss}` — one exercise in one day, or an open slot (`slot: 'pat'` or `'mus'`, `name` empty) filled per client at SEND. `r` is a rep range as text (`"8-15"`), `rir` a number or range (blank reads `0-3` beside sets or reps). `n` `r` `kg` `rir` are week one's; `wk[w]` holds only what week `w` changes, and anything it does not say is the week before's. No weekly load step: load rises from set one on the day. `ss` is shared by neighbours done as a superset |
| `brief` | **the daemon on the PC**; **quest** reads it and never writes it | `''`, dated the day it is for | `{text, todo, t, src}` — Claude's morning brief for that day, added 2026-09-22. `text` is plain lines, `# ` a heading and `- ` a point; `todo` a list of action items, each a string or `{text}`. QUESTS shows it as a foldable card at the top of Today and turns each item into a todo keyed `brief-<date>-<n>`, `src: 'brief'`, due that day, written once, so a deleted one stays deleted. How the row reaches the store is the daemon's business |
| `feat` | **sheet** | the feat's own id, undated | `{t, date, saved}` — this feat's window was shown (and when its picture was saved). The feats themselves are worked out from TRAIN and STATUS rows every open and never stored |
| `msg` | **system** (NOTICE) | id, dated | `{text, kind, style, seed, t}` — one status window that was saved or copied: the text as typed, notice or quest, the window style, and the reroll count its pseudo rewards were drawn with. The draft being typed and every choice on screen are settings, not rows |
| `kcount` | **kitchen** | food id, dated the day counted | `{q, t}` — a hand count of one food: `q` in the food's base unit (g, ml or servings), `t` when. `q: 0` is used up. The latest count by time anchors the stock, which is worked out from counts, `buy` rows and eaten `meal` rows on every draw and never stored |
| `kfood` | **kitchen** | food id, undated | `{min}` — keep at least this much, in the food's base unit. Kept off the food row, written by patch |
| `kplan` | **kitchen** | timestamp id, dated the planned day | `{slot, food, mult, ord, dish}` — one planned food. `slot` is `b`, `l`, `d` or `s` (Breakfast, Lunch, Dinner, Snacks), `mult` a multiple of the food's base amount, `dish` the saved meal it came from, if any. Eaten is never stored here: it is the `meal` row `kitchen-<key>` existing |
| `kdish` | **kitchen** | timestamp id, undated | `{name, items:[{food, mult}], ord}` — a saved meal. `items` is never empty: removing the last item removes the meal |
| `kskip` | **kitchen** | the meal's key, dated the meal's date | `{skip: 1}` — this logged meal did not come out of the kitchen, so it takes no stock off. Kept off `meal`, the way WEALTH's `mark` is kept off `spend` |
| `lpick` `lentry` `lcard` `ltap` | **loadout** | tool id; entry, card and tap ids; all undated | a tool in the kit `{s, at, start, aim}`, a saved worksheet `{tool, at, v}`, a card on My board, one "It happened" press `{at}`. See `loadout/CLAUDE.md` |
| `belief` | **review** | slug of the claim, undated | `{claim, area, q, conf, sum, grade, sumAt, made, ord, of, cert, case, forest}` — one claim Tom holds: `q` its search terms, `conf` how sure he is (0 to 100, absent until he sets it), `sum` and `grade` Claude's read of the evidence, `of` the broader belief a narrower claim was split from, `cert` its GRADE certainty `{c, start, d, why, up, by, at}`, `case` the argument `{pos, pts, ctr: [{q, a}], say}` (`[[paper key]]` cites a study), `forest` its effect-size measures `{g: {name, nul, log, lo, hi}}`. `plain` `{point, cav, by, at}` the point and its caveats in simple words. `common` `{t, said, found}` marks a common claim that is not Tom's own, shown on the COMMON CLAIMS tab: its short name, how it is usually said, the key finding; the conclusion is worked out, never stored. See `review/CLAUDE.md` |
| `paper` | **review** | `pmid:<n>`, `doi:<doi>`, or `c:<author><year>` for Claude's starting bank, undated | `{title, authors, year, journal, kind, n, weeks, pop, cites, url, find, limits, abstract, src, pmid, doi, rob, fund, coi, inc, epmcRetr, retrYes, retrNo}` — one study: `kind` `meta` `rct` `trial` `cohort` `review` `study`, `find` what it found with its numbers, `limits` its shortcomings, `rob` `{t, v, why, by, at, src}` its risk of bias (RoB 2, ROBIS or ROBINS-I, a letter a domain; `src` `full` or `abstract`), `fund` and `coi` its funding and conflicts, `lay` `{did, found, means, cav}` the study in plain words with its caveats, `posts` `[{by, text, fit, why, at}]` what a post said about it and whether it holds, `inc` on a meta-analysis the keys of the studies here it pooled. `free` a link to a public copy of the paper (`''` one looked at and shut). Retracted is worked out from `review/retractions.js`, never stored |
| `evid` | **review** | `<belief>\|<paper>`, undated | `{dir, why, by, ind, t, es}` — what one study says about one belief: `dir` 1 for, 0 mixed, -1 against, absent not judged; `by` `claude` or `tom`; `ind` 1 counts half; `off` 1 (with `dir` 0) read but does not test the claim, counts nothing; `es` `{g, m, lo, hi, n, lab}` its effect on one of the belief's `forest` measures. Kept off both, like `mark` off `spend` |
| `device` | **the shared layer** (`shared/report.js`); every device writes its own | a random id this browser made once, kept in localStorage `mb.device`, undated | `{name, seen, sync, syncedAt, revived, v: {app: version}, errs: [{t, app, m, at}], errN, open: {app: {s, p, r, at}}}` — how this device is doing. `revived` is the last time live sync remade a connection that died asleep, and why. `open` is each app's last open in seconds (`s` drawn and ready, `p` first paint, `r` Rec.ready), shown in DATA as "Opened in X s". An iPhone home-screen app has storage of its own, so it is a device of its own |
| `kpiece` | **OUTER HEAVEN** (`jobs/knowledge.py`), through Backup.exe's inbox; **arc** reads it | `skool|<course>|<page>` or `ramble|<thread id>`, undated | `{src, title, text, subj, ref, born}` — one piece of what Tom made for ARC's knowledge banks: a Skool lesson page (`src: 'skool'`, `subj` from its course, `ref` the course) or a RAMBLES thread (`src: 'ramble'`, no subj). See `arc/CLAUDE.md`, Knowledge banks |
| `postspeech` | **OUTER HEAVEN**, through Backup.exe's inbox; **speak** reads it | the post's id, dated the post day | how Tom spoke in one posted Story or reel, shaped like a `take`: `{m, hits, ev, tx, kind, link, raw, how}`; `raw` false for a reel CLIP cut (ums and gaps removed). Ums are a floor, pauses from Whisper word times. Spec in the SPEAK side-session notes |
| `draftmade` | **OUTER HEAVEN**, through Backup.exe's inbox; **speak** reads it | the take's key, undated | `{take, doc, post, day, kind, permalink, grade, at}` — a SPEAK draft was posted. SPEAK marks its own `draft` done from it; the inbox never writes `draft` |
| `flow` `fbox` `farrow` `fwalk` | **block** (`shared/flow.js`); **home** and **status** write `fwalk` on a pick | `flow` the flow id; `fbox` `farrow` `fid\|id`; `fwalk` the flow id, dated the day the walk began | `flow` `{name, start, ord, short}`; `fbox` `{name, kind: g r t d, x, y, at, floor}`; `farrow` `{a, b, label, gap (minutes, 0 immediately), sleep: 'short' or 'enough'}`; `fwalk` `{steps: [{box, arrow, t, j, jd, n, k, nm}]}` (key `my-routines` for his BLOCK plan followed with no chart, `k` the ticks the step wrote), `j` the STATUS entry the step wrote, `n` the lines written while there `[{k, d}]`. See `block/CLAUDE.md`, the Flow tab |
| `kcook` | **kitchen** | uid, dated the day cooked | `{food, n, t, items: [{food, mult}]}` — a batch of a recipe cooked |
| `kwant` | **kitchen** | uid, undated | `{text, food, t}` — one thing typed on the To buy list. `food` only when the words are one food's name |
| `receipt` | **receipts**; the reader on the PC through Store.exe; **kitchen** files shop receipts and labels | the photo's name, undated | `{file, src: receipt gcash bank label other, date, merchant, total, lines: [{text, plain, qty, unit, each, amount, edible}], label, unsure, state: new filed skipped, spend, shelf}` — one photo the PC read. A GCash or bank slip is filed in RECEIPTS |
| `alias` | **kitchen** | a shop's wording, normalised, undated | `{food}` or `{off: 1}` — what that wording is, answered once |
| `buy` | **kitchen**, from a receipt's lines or typed by hand; **receipts** wrote it until 2026-12-29 | `<receipt key>-<line>`, dated the receipt day; KITCHEN's is a timestamp id, dated the day bought | `{food, text, qty, unit, each, amount, shop, receipt}` — one line off a receipt. `unit` is `kg`, `g`, `L`, `ml`, `pc` or blank, and any field may be missing. KITCHEN's is `{food, text, qty, unit, t, src: 'kitchen'}` and never comes with a `spend` |
| `phone` `pplace` `papp` | **the shared layer** (`shared/phone.js`) | `phone` undated `''`; `pplace` the send time, dated; `papp` the app's slug, dated | `phone` `{at, k, n}`: when the iPhone was last heard and with what. `pplace` `{lat, lon, t}`: where the phone was when the Shortcut ran. `papp` `{name, spans: [[from, to]], open}`: one app's open spans that day, from the Shortcut's app automations, a span past 4 hours dropped as a missed close |

### Many writers is fine. Replacing a payload you did not read is not

Set by Tom on 2026-09-06: *"it's not a crime for multiple things to write the
same entries, I'm sure we can have it so that it's no problem."* He is right,
and this section replaces the old "one writer per fact" rule, which named the
wrong culprit and would have blocked useful work for a bad reason.

**The store is already safe for many writers, at row granularity.** Every row
has an id derived from its own identity, `updated_at` settles conflicts per
row, deletes are tombstones so they travel, and two apps on one device share
one live picture of the store, so a food PORTION saves is a food STATUS reads
in the same instant. Two apps writing two different rows can never collide.
Two apps writing the SAME row, one after the other, is a comparison, not a
guess.

**The thing that actually loses data is a writer that replaces a payload it
did not fully read.** `Rec.set` overwrites the whole payload. So an app that
rebuilds a row out of its own idea of the fields deletes every field it does
not know about, silently.

That is not a two-writer bug. It has already happened, and here is the case,
because it is the clearest teacher in the repo: PORTION wrote `base.ca`, the
calcium off a label. STATUS's food editor then rebuilt `base` from its own
list of nutrients, which had no calcium in it, and pressing Update dropped the
figure with nothing said. **One** writer doing that would do the same damage to
a field written by a newer build of itself, or restored from a newer backup.

So the rule is not about who writes. It is:

1. **Change a row by merging into what is there, never by rebuilding it.**
   Read the row, change your fields, write it back whole. `Rec.patch` does
   exactly that in one call. An app that owns
   only some of the fields must carry the rest across untouched.
2. **Only write what you have shown the person.** A row you have not put on
   screen is a row you have no business rewriting.
3. **Types still have an owner**, and it is still a useful thing to say, but
   it now means *this app is responsible for the shape* — not *no one else may
   write it*. Ownership names who to ask, not who is allowed.

`tick` has always worked this way on purpose: any app may tick anything,
because one cell per activity per day is one fact and later save wins. That is
what makes a tick in BLOCK show up in the habit tracker.

`food` is written by both STATUS and PORTION, and that is fine under the rule
above rather than an exception to it.

**Many writers means many tabs.** Each app pushes the rows it registers into
its own `_Data · <app>` tab on the sheet, so an app that shows rows another app
writes names that app in `IO.register`'s `reads`, with the types, or on a device
where the other app is not open it never sees them (foundation item 19).

**What the store could not do until 2026-09-15:** merge two DEVICES' edits to
different fields of one row. It can now: FIELD TIMES in `records.js` merges a
field at a time, and a list such as a day's weigh-ins joins by entry. Rule 1
still matters on one device, because a writer that rebuilds a payload deletes
a field in the same write, before any merge happens.

**Why any of this is careful at all:** SystemOS, a predecessor, synced one
large JSON blob with last-write-wins and lost data silently across devices.
Rows fixed the blob half. Rule 1 is the other half.

---

## What "today" means

**The calendar day.** Nothing else.

There used to be a day-start hour, default 4am, so anything logged before then
counted as the day before. Tom asked for it gone on 2026-08-20 and it is gone,
along with its setting and its grace window. `day.js` keeps the machinery with
`startsAt` at 0, where it does nothing — bringing it back would be one number,
but do not, without being asked.

**Any past date is always editable.** Backfill is normal, not an exception. The
future is not a record and cannot be ticked.

---

## Themes and colours

Two layers, deliberately separate. ARC established this model and `shared/skins.js`
mirrors it exactly.

**The hierarchy is STYLE > shared > every other app.** Set by Tom on
2026-08-21, and it settles who wins an argument about how things look:

1. **STYLE decides** what a theme is allowed to change. If a theme needs a
   lever that does not exist, that is a real requirement, not a nice-to-have.
2. **`shared/` implements it.** `skins.js` grows the lever, and every app gets
   it for free because components read tokens. A session working on the
   foundation is allowed to change `skins.js` for this reason.
3. **Every other app obeys.** An app never invents its own theming, never
   hard-codes a colour or a corner, and never fights a theme. If a theme cannot
   reach something in an app, the app is wrong and the app changes.

The practical test: if changing a theme in STYLE does not change an app, that
app has a bug.

**The contract is `shared/THEMING.md`.** It lists all ninety-two tokens with
what each is for, the seven things an app may never do, and the three ways to
prove an app obeyed — the first of which is STYLE's own measured highlight,
which cannot flatter you. Read it before touching any app's CSS.

**Theme:** structure, fonts, corner shape, texture, and the colours it ships with.
**One choice for the whole system** (Tom, 2027-01-01: "Themes will always be
system wide and cover everything"): one row, `setting` `suite.skin`, written by
`Skins.choose` and followed live by every open app, device and native window.
Never build a per-app theme again, and never ask which apps a theme covers.
**Block is the default** (Tom, 2026-09-14): with no theme chosen it opens in Block, with a
gold accent, `#F0B323`. It sits first in `skins.json` because first is what
`Skins.restore` falls back to, so keep it first. They live in
`skins.json`, and every one differs by more than its colours. Ember, Violet,
Matrix and Mono were dropped on 2026-08-21: they were Ice with a different
accent hex and nothing else. Changing one colour is an edit in STYLE, not a
whole theme. `_smoke.html` now fails if two themes share a shape.

**Colours:** six named fields (`bg`, `panel`, `line`, `ink`, `mut`, `acc`) plus six
node and chart colours, sitting on top of one theme. Saved per theme in
`suite_palettes`, never written back to `skins.json`.

`Skins.apply(skin, palette)` paints without saving, which is what makes live
preview work. `isCustomised` and `clearPalette` give the reset.

Everything else, thirty-odd tokens, is derived from those. **Components read
tokens, never raw colours.** That one rule is what keeps themes working.

**The feel layer.** A theme also owns how a box is *drawn*, not just its
colour: `texture.cut` drives the whole radius family, `weight` the border
thickness, `depth` picks one of soft, flat, bevel or glow, and `track` and
`motion` set letter spacing and tempo. A theme may also carry `css`, its own
stylesheet over the shared class names, swapped wholesale when the theme
changes. That is what makes a theme feel like a different universe rather than
a recolour. Apps still write no theme CSS of their own.

**Material.** Since 2026-09-15 a theme also says how a card and a row are
drawn, and BLOCK is the reference: a card is `mb-card`, the dark glass
BLOCK's lanes are, and a row inside it is `mb-plate`, a plate in its own
colour, `--c`. Block, the default theme, asks for `plate`; every other theme
is `flat` and draws exactly as it did. An app puts the two classes on and
writes no background, border or shadow of its own. `shared/THEMING.md`,
Material, has the tokens. The first try tinted whole cards; Tom: "looks
worse". BLOCK tints rows, never cards.

**Icons.** `shared/icons.js` is the master set: about fifty drawings carrying
about a hundred and fifty buttons. A button asks for a ROLE (`add`, `today`,
`food`) and many roles point at one drawing. **Look for an existing role before
adding one, and an existing drawing before adding one of those** — a new drawing
is another thing to keep in step across every theme. A theme changes the icon's
`weight`, `cap`, `join`, `fill` and `wobble`, never its shape, which is what
stops a new theme costing fifty new paths. STYLE's ICONS tab is the database:
it shows every drawing with its buttons hanging off it, and audits every app for
buttons still drawn with a plain Unicode character.

**A character is not an icon.** It renders differently on every device, cannot
take a colour, and vanishes when a font does. Never put one in a button.

**What a theme may never touch:** the spacing scale, padding, margins, or the
44px tap target. It changes how a box is drawn, never where it sits or how big
it is. Density was rejected on 2026-08-21: it reflows every hand-tuned layout. A theme's own CSS setting `padding` on a card is the same
mistake as changing the spacing scale, and five themes were doing it until
2026-08-22 — cards were a different size depending on which theme you wore.
`_smoke.html` now fails on it.

**Icon packs are a file.** One JSON object with `kind: "motherbase.iconpack"`,
a `style` (the stroke recipe) and optionally `paths` (drawings by name). Drag
one onto STYLE's ICONS screen. Installed packs are a setting, so they are in
the backup.

**STYLE owns sound too.** Look, sound and feel are one idea. A theme may carry
`sound: "<pack id>"` and choosing that theme chooses its sound pack.

---

## Sound

Synthesised, no files, works offline. Sound themes and instruments are chosen per
app; themes are not, they are system wide.

- **Small actions stay small.** A tick is a short dry click. If everything
  celebrates, nothing does.
- **The finish escalates.** One note for a block, a chord for the whole day. The
  reward scales with what was actually finished.
- **Streaks climb** the scale as they grow, capped at an octave.
- Nothing but the finisher runs past about 200 milliseconds.

---

## Backup and export

Two different jobs, never conflated.

**Backup** is a `.json` of one app's rows. Restorable, and boring on purpose.
Restore **merges** by default: every row carries `updated_at`, so an old backup can
only fill in what is missing, never overwrite something newer. Rewind, which does
discard newer work, is a separate button behind a confirm.

**Export** is a spreadsheet, readable and not restorable, and the panel says so. A
Calendar tab with activities down the side and dates across the top, and a Log tab
for pivots. SheetJS if it loads, CSV if it does not.

**The nightly backup** (2026-09-30): Windows' task "Motherbase backup" starts
`desktop/Backup.exe` at 4am and after sign-in. It opens `tools/backup.html`,
unseen, in the desktop programs' store (`desktop/data`), waits for `Rec.ready`
and for LIVE SYNC to catch up, and writes the home screen's "Back up
everything" file to `Documents/Backups/Motherbase nightly`, outside any repo,
the last 30 kept, `backup.log` beside them. Any app's DATA, Restore merges it
back. `desktop/README.md` has the rest.

**The inbox** (2026-11-16): the one door from a program on the PC into the
store. Backup.exe hands every `*.json` in `Documents/Motherbase inbox` to
`tools/backup.html` before it loads; a file is `{kind: 'motherbase-inbox',
rows: [{type, date, key, payload}], gone: [{type, date, key}]}`, only the
types in the page's `INBOX_TYPES` go in, and taken files
move to `done/`. Once a day, signed in, so rows reach every device through
live sync. `Backup.exe --force` runs it now. A file named `train-cleanup-*.json`
may also carry `fix` (fields merged into TRAIN `exercise`, `set` or `excat`
rows still alive), `make` and `fixGone`: Claude's data cleanups, built from a
backup, never a whole payload (2026-11-16). A `big-*.json` is Store.exe's: rows
over 64KB made in a native window, merged with their own time (`NATIVE.md`, Big rows).

The Data button turns amber once a backup is 14 days old. LIVE SYNC carries
no photos (a row over 64KB), so a backup or the sheet is still the only copy
of a photo anywhere but the device it was taken on.

**Where the sheet is set up.** Tom, 2026-09-14: the Google Sheet setup (the
script, the automatic switch, syncing every app) lives on the home screen and
in STATUS only. Every other app's DATA tab ends with a box to paste the sync
link and a Sync now button, drawn by `IO.syncRow`, and nothing more. The link
belongs to the suite, so pasting it in one app pastes it for every app on that
device. An app that draws its own full setup passes `sync: false` to
`UI.settings`.

**The sheet is the optional backup.** Since 2026-09-23 LIVE SYNC is how
devices agree; the sheet stays for a copy he can read and for photos. It never
becomes a dependency. Setup stays: create a blank sheet, paste in a short Apps
Script, click Deploy, paste the URL into settings once.

---

## Behaviour design rules

These come from evidence, and they are not up for redesign on taste. Sources are in
`quest/BRIEF.md`: Lally 2010 on time-to-automaticity and missed days, Gollwitzer &
Sheeran 2006 on if-then plans, Nunes & Dreze 2006 on endowed progress, and
Duolingo's published streak-freeze results.

- **Design for month 6, not week 2.** Adherence declines in essentially every
  study. Build for the version of him who is bored of it.
- **Forgive one missed day silently, intervene at two.** A single miss is
  statistically invisible to habit formation. Two or three consecutive misses slow
  it measurably.
- **Streaks continue if he logs anything at all**, decoupled from hitting the goal.
  Freezes are granted automatically, capped, and spent silently on a miss. Never
  offer a freeze as a choice at the moment of failure: the at-risk user is by
  definition not opening the app.
- **Any progress bar starts above zero, with a stated reason.** The head start only
  works when the reason is given.
- **Optional cue fields are phrased as a moment, not a reminder.** If-then plans
  specifying when, where and how are among the best-evidenced interventions there
  are.
- **No levels, no XP.** Removed deliberately from an earlier version. Do not add
  one back.
- **Never remove earned progress.** No decaying tiers, no lost history. Turning a
  field off keeps its data.

### Beyond habit formation

Added 2026-09-05 at Tom's instruction: "Expand your knowledge to developmental,
positive, and performance psychology." The rules above are drawn almost entirely
from habit research, which is good at stopping relapse and says nothing about
whether the thing is worth doing. These three fields fill the gap, and each one
has a concrete consequence here.

**Self-determination theory — autonomy, competence, relatedness.** Motivation
that lasts comes from these three, and an extrinsic frame laid over an
intrinsically motivated act *reduces* it. That is why "trained, so the letter
went up one" was removed: it turned training into a move in a scoring game, and
once it is that, the score is what gets protected on a bad week. **Never tell
him what a behaviour did to a number.** State the behaviour, show the number,
let him join them.

The suite is strong on autonomy — he defines every field, target and standard.
It is weak on **competence**, which is evidence you are getting better, not
evidence you complied. Adherence percentages are compliance. A personal best, a
thing that used to be hard and is now automatic, a block that has run 30 days
straight: those are competence. Build more of those.

**Self-efficacy (Bandura).** The strongest source of believing you can do a
thing is having done it. So the app should be able to show him **what he has
already done**, on demand, especially when he is failing at something else. A
screen that can only describe the current week is missing its most useful move.

**Deliberate practice, and flow.** Both need difficulty matched to current
ability — too easy is boring, too hard is quitting. Every target in here is
fixed until he changes it by hand. **A target that has been missed for three
weeks is not a target, it is furniture.** Offering to lower it is not
lowering the bar, it is the only way the bar does anything.

**Scaffolding and the zone of proximal development.** The next step should be
just past what is comfortable, and supported until it is not needed. BLOCK
already says this in its own advice — shrink it until it is almost too easy,
attach it to something automatic, let the size grow back. That instinct is
right and should spread: **anything the app suggests should be one step from
where he is, never the finished version.**

**Positive psychology, and what this suite has none of.** There is no mechanism
anywhere for noticing what went well. The journal holds entries and nothing
ever surfaces them; the grade names what cost the most and never what carried
the week. Savouring and benefit-finding are among the better-evidenced mood
interventions there are, and they are cheap: showing him a good day from a
month ago costs one query.

**What none of this licenses.** No praise for its own sake, no streaks-as-
pressure, no levels, no XP — those rules stand. The test for anything added
under this heading: does it help him see something true about himself that he
could not see before? If it only makes him feel good, it is decoration.

---

## Testing, not optional

There is no test framework and Tom cannot test code himself. **Check whether `node`
exists before relying on it** (`node --version`): cloud sessions have it, Tom's PC
does not (checked 2026-12-29). Use the browser either way, which is better than `node --check`
because it runs the real thing rather than only parsing it:

1. Serve the folder on a port of your own, bound to this PC only:
   `py -3 tools/serve.py 8811`. Never 8777, which is OUTER HEAVEN's board.
   It binds 127.0.0.1 only (a server on every address put Motherbase on the
   wifi on 2026-09-28) and answers every file no-store: plain `http.server`
   let the browser reuse hour-old scripts, and five smoke checks failed on
   code already fixed (2026-09-30). The smoke's first `harness:` check names
   any file it ran stale.
2. Open it with the browser tool, drive it with JavaScript, read the console.
3. Run `_review.html` at the root. It opens every app in turn, checks each one
   draws and every tab works, runs `shared/_smoke.html` inside itself and folds
   the result in, and looks over whatever rows are on the device. One page,
   one tally. `shared/_smoke.html` on its own is still there for when you are
   working on the foundation and want its checks without the apps.
   Every check must pass.
   Since 2026-10-22 each app also gets the four DESIGN.md checks (tom-context,
   section 6): 44px targets on a touch screen, no words under 12px, no words
   past their box or sideways scroll, one-sentence empty states. What an app
   has not fixed yet is in `KNOWN` at the top of those checks, shown as a
   note; fix it in the app and take the line out, never add one to get green.
   **Load it with a `?cb=<something new>` on the end.** The browser caches these
   files hard, and a run against a stale copy is worse than no run: it reports
   green on code you have not tested. Run it at phone width too — some checks
   only mean anything at one width.
4. **Before a client push, run it in Safari's engine too:** `py -3
   tools/safari-check.py`. It serves the repo itself on 127.0.0.1, runs
   `_review.html` in WebKit at iPhone 13 Pro size (390 x 844, touch, a fresh
   store) and prints the tally and every failure; exit 0 is all passed.
   WebKit is the engine inside Safari, not Safari: the keyboard, Add to Home
   Screen and iOS's storage rules are still only proved on the phone.
   `--engine chromium --width 1280 --height 900` runs the same review in a
   Chromium no other session shares, which is also the way round the Browser
   pane when its tab is hidden: a hidden tab slows the review's frames until
   the apps after QUESTS time out. Playwright for Python is installed;
   `py -3 -m playwright install webkit` timed out on this PC on 2026-09-30
   while curl reached the same address, so the WebKit and headless Chromium
   zips were fetched with curl into `%LOCALAPPDATA%/ms-playwright`
   (`webkit-2359`, `chromium_headless_shell-1243`).
   **Fixed 2026-10-25:** from 2026-09-30, WebKit failed one check,
   "foundation: the shared checks ran, never finished". In a frame, WebKit
   gives the page's own load no history entry, so the smoke page's first
   `Mobile.trap` back landed on the frame's starting `about:blank` and
   unloaded the page. The smoke page now pushes a floor entry of its own
   before any history check when framed; 210 of 210 in WebKit.
5. Clean up any test data you wrote, and stop the server.

**Always test:** record merge including the two-device case where each device wrote
a different field, export and import round trips, schedule due dates at interval
boundaries, alternating cycles, scoring with as-needed and rest days, streak freeze
granting and spending, day boundary behaviour either side of the start hour, and
theme contrast maths.

Never claim something works because it should. Claim it because you watched it.

### Write the check one level under the bug

Added 2026-09-04, after STATUS's export was fixed three times for what turned
out to be one cause. Each fix was a real fix and each was tested by looking at
the picture, and the next symptom arrived anyway, because the thing being
tested was the symptom.

**A check that names a symptom only ever catches that symptom.** "The calories
are the right colour" would have passed while the labels were still wrong. The
check that earns its keep is one level under: *did the picture keep what the
page was handing it* — which is the actual mechanism, and fails for every
symptom that mechanism can produce. `shared/_smoke.html` has that one now, and
it caught a second bug in `IO.shot` the first time it ran.

Ask, before writing a check: what is the ONE thing that, if it broke, would
produce all of these? Test that.

### The harness must not join in

`_review.html` loaded `records.js` itself at first, so it could look at the
rows. That made it a SECOND live copy of the store sharing one localStorage
with the frames it was driving, and rows a frame deleted came back — written
out again from the page's older picture of the world. Three checks went flaky
and none of it was the app's fault.

It has no `<script src>` of its own now. Every row it reads, it reads out of a
frame. A thing that watches must not also be a thing that writes.

### A red check nobody reads is worse than no check

The sheet-position check failed on every run for weeks because it asked where
something was in a window with no height, which is what a hidden preview pane
reports. Permanent red trains you to skim the list. If a check cannot answer
its question in the environment it runs in, make it ask a question it can
answer, or take it out.

---

## Known traps

- `display:contents` is broken in Safari CSS grid. Use inline
  `grid-template-columns` per row.
- Flex inputs without `min-width:0` clip the stepper button off screen.
- iOS clears browser storage after 7 days of no visits unless the app is installed
  to the home screen. Never let data loss be silent.
- A duplicate function defined in both an external script and an inline `<script>`
  resolves in favour of the inline one, silently. Audit for duplicates.
- GitHub Pages caches aggressively. Bump a `?v=N` query parameter on shared files
  when hosting returns.
- `let` and `const` at the top level of a classic script are not properties of
  `window`. Reaching them from a test harness needs `frame.contentWindow.eval`.
- Anything flagged `custom` passed to `Skins.apply` gets persisted. A live preview
  must not be flagged custom or it leaves a trail of half-made themes.
- **Windows filenames are case-insensitive.** `Claude.md` and `CLAUDE.md` are the
  same file, and writing one silently overwrites the other. This has already
  happened once. Check with `git ls-files` before creating a file whose name
  differs from an existing one only in case.
- `py -3` is the Python launcher here. Plain `python` hits the Microsoft Store stub
  and fails.
- **A Python patch script eats backslash escapes.** Writing a JS regex inside an
  ordinary `""".."""` string turns `` into a backspace character and `
` into a
  real newline, silently — the file looks fine and the regex is broken. It has
  cost three bugs in one day: `9pm` returning nothing, and a regex split across
  two lines. Use a raw string (`r""".."""`) for anything containing a backslash,
  or write the file with the Write tool instead.
- **A literal closing script tag inside an inline script ends the script element**,
  even inside a comment. Writing `<script src=...></script>` in the kernel's own
  doc comment silently truncated three apps. ARC's `'<scr'+'ipt>'` split is the
  same defence. Never write the closing tag inside inline code.
- An app that computes its own `today` will disagree with `Day.today()` the moment
  the clock is past midnight but before the day-start hour. BLOCK did exactly this
  and published its plan on a date nothing else was reading.
- **`sw.js` serves a page inside a frame too, so a test can run code you
  already changed.** A `?cb=` on the frame's address does not help: the cached
  copy answers first by design. Watched 2026-09-22, where a frame ran a TRAIN
  from two edits ago and the checks passed on it. Before driving frames,
  unregister the service worker and empty `caches` once in that tab, or open
  the parent with `?nosw=1`.
- **A setting that remembers "I already wrote this row" breaks under live
  sync.** A setting is one row, so two devices each writing it keep only the
  later one's list, and a device opened before the synced rows arrive trusts
  its empty local picture. WEALTH's bill todos (`wealth.billMade`, up to five
  copies of each bill), ARC's reviews (`arc.skmade`) and COACH's WEALTH clients
  all wrote duplicates this way on 2026-09-23. Before writing a row you make
  on someone's behalf, look for its key on EVERY date, and its tombstone too;
  never rely on a remembered list alone, and give the row a key that is the
  same on every device. Saving a default on open is the same mistake: the
  home screen saved its factory layout on a device that had not synced yet,
  stamped newer than his real one, and sync spread it everywhere
  (2026-09-25). Write a setting only when the person changes it.
- **A shared-file fix reaches a device on its SECOND open.** On the hosted
  main copy nothing is stamped, so `sw.js` answers from the kept copy and
  refreshes in the background. Watched 2026-09-24: the journal dedupe was live
  on the phone browser and not in STATUS.exe until it was reopened twice.
  After pushing a `shared/` fix, reopen the desktop programs twice (close
  normally, never kill) before saying it did not work.
- **An iPhone home-screen app is resumed, not opened.** The same page runs
  from memory for days and a resume fetches nothing, so "the next open" may
  never come: TRAIN sat on 1.0.61 for three days (2026-10-18). `mobile.js`
  now asks sw.js on load and on a resume after 15 minutes away, and reopens
  fresh if the code is old and he has not touched it. Anything that must
  run "when the app opens" also needs `visibilitychange`. See `shared/CLAUDE.md`,
  Catching up.
- **No page of the suite can talk to a program running on his PC.** The suite is
  served over https and every local program here serves http, so a fetch from
  tomoncupa.github.io to `http://127.0.0.1:<port>` dies as "Failed to fetch"
  (watched 2026-09-23 against the real hosted home screen and the real OUTER
  HEAVEN board). A daemon reaches the store only through a FOLDER the browser
  has been given permission to read, which is the receipts pipe, or later
  through live sync. Do not design a feature around the page asking a local
  program for anything.

- **A regex over an HTML tag stops at the first `>`, and a tag can hold one.**
  The old favicons are `data:` SVGs with `<text>` inside the attribute, so
  `<link rel="icon"[^>]*>` matched half the tag and left the rest printed on
  15 pages (2026-09-23). Replace the whole line, then grep for leftovers.
- **Staging a whole file commits another session's half-done edit in it.**
  WEALTH 1.0.30 shipped a foundation session's broken icon line that way.
  Before `git add <file>`, read `git diff <file>` and stop if you did not
  write every hunk. It happened again 2026-11-16: a GOALS commit (6726841)
  carried a HOME session's untested zoom hunks out under HOME 1.0.117. To
  commit only yours: save `git diff <file>` to a patch, keep your hunks,
  `git apply --cached` it, and check `git diff --cached <file>` before
  committing.
- **Never pick your own elements by a short class name alone.** `Chart.header`
  draws its date line as `.w`, the home screen's card class, and `fitGrid`
  took those lines for cards, threw during boot and left the dock and clock
  undrawn on every refresh (2026-09-23). Select by position (`:scope > .w`)
  or a class no shared file could plausibly use.
- **A panel that draws its own version of a shared row misses everything the
  shared row gains later.** The home screen and STATUS draw their own sheet
  setup (`sync: false`), so LIVE SYNC, added inside `IO.syncRow`, never
  reached either until Tom went looking for it. When the shared row grows,
  grep for the panels that opted out.
- **Never stamp a test row in the far future.** `_smoke.html` merged two
  rows dated 2999 to make them win; they stayed as tombstones, live sync
  carried them to every device, and every device's sync boundary followed
  them, so nothing synced anywhere for days (found 2026-09-24). `cloud.js`
  0.1.2 now ignores a stamp more than a day ahead, but a test that needs a
  newer row uses now plus a minute.
- **A desktop program's store can be read without clicking.** Start it with
  `WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS=--remote-debugging-port=<port>` and
  drive `Rec.export()` / `Rec.merge()` over the DevTools socket. Used once on
  2026-09-23 to move the old folder-copy rows into the hosted copy. Close the
  program and relaunch it without the variable afterwards.

- **Never draw text on top of an accent fill.** A bar, a chip or a progress
  strip painted `var(--accent)` is a different colour in every theme, so no
  one text colour is readable over all of them, and a PARTIAL fill puts the
  same label on two backgrounds at once — `--accent-fg` cannot save that
  either. Cap the fill short of the top and keep the label in the band above
  it, scaling every fill the same so what the bars are read for is untouched.
  COACH's week strip, 2026-09-24: white set counts on gold.
- **Live sync's database keeps no empty list, empty object or null.** A
  payload of only those arrives with no payload at all, and a field holding
  `[]` arrives missing. BLOCK's `{v: []}` settings stopped its board drawing in
  Chrome, and a new day's `routines: []` came back as "runs every routine"
  (2026-09-25). `cloud.js` 0.1.5 gives a stripped row `{}`; an app whose
  meaning depends on an EMPTY list must also carry a flag that says it was
  chosen, as BLOCK's `picked` does.
- **A `flex:1` title beside a `flex:1` spacer splits the bar between them.**
  TRAIN's header pushed its icons right with an empty `.spacer{flex:1}`, and a
  screen title was `flex:1` too, so "Cuffed External Rotation" was given 81px
  of bar beside 73px of nothing and clipped at every font size (2026-09-24).
  A spacer and a thing that wants the room cannot both grow: stand the spacer
  down whenever there is something to fit.
- **`mb-tap` means a control can be drawn smaller than 44px and still be 44px.**
  It expands the hit area with a pseudo-element without changing the drawing,
  so a row full of 44px-tall icon buttons can come down to a 32px drawing and
  measure 44x44 to a thumb. TRAIN's set rows went from 61px to 44 that way. Check
  the computed `::after`, not the button.
- **A sheet opened from another sheet's button walks history off the page.**
  Closing a sheet queues a `history.back()` that lands a moment later; a
  sheet opened in the same tick pushes its entry first, the late step takes
  it, and closing the second sheet then steps back to the page before the
  app. FORGE's SEND → fill list did exactly this (2026-09-25), and so did
  TRAIN's Menu → Training Routines → LOG ALL, back to the home screen.
  **Fixed at the root the same day:** `Mobile.trap` now holds a new entry's
  push until a back already on its way has landed, and one smoke check
  closes and opens in one tick and must unwind to where it began. A page
  that calls `history.pushState` itself is not covered; go through
  `Mobile.trap`.
- **`Rec.all` hands rows back in no order**, and a payload's `ord` usually
  numbers a row inside its own group, so it cannot order the groups. A list
  that must read back in the order it was entered sorts on the row KEY, which
  is a timestamp for anything keyed the suite's usual way. COACH printed a
  session's exercises in whatever order the store felt like, 2026-09-24.
- **A drag that stops the page scrolling must say so before the finger lands.**
  A phone decides at touchstart whether anything can cancel the scroll, so a
  non-passive `touchmove` listener added once a row is lifted is ignored: the
  list scrolls, the browser sends `pointercancel`, and the row drops back.
  TRAIN's day drawer shipped that way and never moved on the iPhone
  (2026-09-25). Put the listener on the list from the start and call
  `preventDefault` only while something is lifted, and give held rows
  `user-select:none` and `-webkit-touch-callout:none`. TRAIN's `holdToMove` and
  STATUS's `makeTilesSortable` both do.
- **Match a standard row by its NAME, not a key you would have made.** An
  import brings its own keys (FitNotes groups are `fn<id>`), so TRAIN's
  `fillCats` looked for `forearms`, missed his own Forearms, and added a second
  one (2026-09-25). Before adding a default, look for one with that name.
- **`Mobile.swipe` moves a row's contents onto a face, and the face is
  transparent.** Its `background:inherit` takes nothing from a row with no
  fill, so the red action shows through, and the row's own flex layout and
  height no longer reach its contents. Draw the layout, the page background
  and any selected colour on `> .mb-swipe-face`, less the row's hairline, or
  a 44px row becomes 45. TRAIN's set rows, 2026-09-25.
- **A character the display font lacks falls back to another font, and the
  line grows.** `≈` in Chakra Petch made TRAIN's WEIGHT label a pixel taller
  (2026-09-25). In a label that must not move, stay on characters the font has.
- **A cloud session can push the client copy from a branch main has not
  merged.** On 2026-09-25 `Mainmenu-client` carried FORGE from
  `claude/tom-only-program-builder-vatd4l` while main had newer TRAIN. `git
  fetch` the client repo before pushing a build; if its newest commit names
  work main lacks, do not push over it, say so.

- **A reader of TRAIN's `set` rows must apply TRAIN's warmup rule.** A set
  is a warmup when marked, else when its comment says "warmup", "warm up" or
  "wu" (`TRAIN.noteWarm`); `warm` is not stored for those. `range.js` skipped
  only a stored `warm` and counted 12,370 sets where Profile says 12,209
  (2026-09-25). COACH, SHEET and any widget reading sets need the same rule,
  and a stored 0 beats the comment.
- **A reader of a set's weight as strength must know an assisted lift.** On
  an assisted machine `kg` is help, so less is stronger: the name says
  "assist" unless `exercise.assist` is 1 or 0. Records compare the help
  negated; volume and 1RM use bodyweight minus help, or leave the set out
  with no weigh-in. 70 lb of help x 13 outranked 50 x 16 everywhere until
  TRAIN 1.0.83, COACH 1.0.30 and SHEET 1.0.7 (2026-11-16). `range.js` knows no
  exercise, so its callers hand it the load.
- **When the Browser pane is not drawing, a coordinate click lands on
  nothing** and screenshots time out; typing into a box that never got focus
  is lost too. Focus the box and press the real control with `.click()` from
  the page (it still runs the control's own handler), and read the result
  from the page. Watched 2026-09-25 on TRAIN's SAVE.
- **An UNDO snackbar lasts six seconds.** A test that presses UNDO after a
  few tool calls presses a hidden toast and reports the undo broken; TRAIN's
  merge was nearly misdiagnosed that way (2026-09-25). Press it in the same
  batch as the action, or call the undo the toast was given.
- **`_review.html` waits for a press and takes about 80 seconds**, and the
  browser tool gives up on a script after 45. Press Run the review with
  `.click()`, then read the tally in calls of 40 seconds or less
  (2026-09-29).
- **A global named after a web standard may already exist in Safari.** WebKit
  has a built-in `Report`, so a shared file guarded by `if (g.Report) return`
  never ran on an iPhone while Chrome, which has none, passed every check
  (2026-09-30, caught by `tools/safari-check.py`). Give a global a name no
  browser would use (`DeviceReport`), and run the WebKit check.
- **Starter rows go through `Rec.seed`, never plain `Rec.set`.** A second
  device opened before signing in wrote STATUS's and TRAIN's starters with
  today's time, and on sync they beat what the person had set on the first:
  kg went back to lb, deleted lifts came back (2027-01-02). Inside `Rec.seed`
  a new row is dated 2000 and a deleted one stays deleted.
- **Never `Rec.merge` a row with an id you made up.** The store finds a row
  by the id it derives from type, date and key, so a hand-made `id` is a
  second row that `Rec.all` and `Rec.map` list and `Rec.get` cannot see, and
  the app shows a ghost (2026-09-25). Seed test rows with `Rec.set`.
  Since 2026-11-16 `Rec.merge` refuses a row whose id names a different
  type than its `type`: TRAIN's `?client=` adapter hands out copies with the
  client's id and TRAIN's type, and 769 came back on the PC as Tom's own sets
  and exercises. Never pass a row from `Rec.all`, `Rec.export` or `Rec.on`
  inside a `?client=` TRAIN into another store.
- **A bulk merge of sets on a page that has not read them is held, not
  written** (2026-09-30). `Rec.merge` of a kept-out type before it is in
  queues the rows until it arrives, so they are compared with the stored
  copies; a page that closes first never writes them. The demo's seeder lost
  every set that way on its first run. Call `Rec.need()` before a bulk merge
  or a restore. A `patch` or `del` of a set before sets are in is queued the
  same way and returns null.
- **A demo tab stays a demo.** `?demo=1` sets a flag in that tab's
  sessionStorage, which its frames share, so a later plain address in the
  same tab is still the demo, and so is a `_review.html` run there: its apps
  are frames. Press LEAVE DEMO or open `?demo=0` first.
- **Clean test rows from a page that loads no store, in both halves, by
  parsed row.** A localStorage name is `mb.r.<user>|<type>|<date>|<key>`, so
  match the parsed `type` and `key`, not the name. A page that loads
  `records.js` copies every localStorage row missing from IndexedDB back in,
  so deleting from one half there brings rows back; and leaving
  `_smoke.html` mid-run strands rows typed `smoke-<n>`. Each cost a failed
  `_review.html` on 2026-09-25 (TRAIN 1.0.36).

- **A chart colour is a line colour, not a word colour.** `--data-1` to
  `--data-6`, and an app's `--c` taken from them, are pinned to read as a
  line, and on a light theme Lego's yellow measured 1.04 to 1 as words. The
  home dock printed the open app's NAME in it (2026-09-30). Put words in
  `--text-1` and the colour on the icon, a tint or a ring.
- **A contrast check that reads computed colours must convert them and stop
  the fades.** `getComputedStyle` hands a `color-mix` back as `color(srgb
  ...)` or `oklab(...)`, which a regex for numbers misreads, and `.mb-press`
  fades its background over 90ms, so a read straight after a class change is
  mid-fade. Paint the value into a 1px canvas and read the pixel, with
  `transition:none` injected first (2026-09-30, the home dock).
- **A picture drawn as an SVG image can fetch nothing and inherits the
  body's written-out text colour.** Every `IO.shot` picture came out in the
  device's plain font with every word one colour (2026-10-02): the wrapper
  copied `-webkit-text-fill-color`, and the image could not load the theme's
  fonts. `IO.shot` now skips those properties and writes the fonts in as data
  (`IO._faces`). Anything that builds its own SVG picture must do both.
- **`Chart.spark` fits its lowest value to the floor.** Right for a trend
  in a tile, wrong for a count: TRAIN's sets per week drew 74 to 54 sets as
  a crash (2026-10-05). A count or a volume is drawn from zero:
  `Chart.make` with `ySet(0, hi)` and the same area, line and end marks.
- **Rules Tom gives in a session beat the general style docs.** On
  2026-10-02 a TRAIN frame was redrawn from THEMING.md and lost what he had
  asked for an hour earlier (no boxes, nothing in the middle); his words:
  "don't let the style guidelines overwrite what I've told you this work
  session". Write his rules into the module's brief as they come, and check
  each redraw against them.
- **A page that reloads once something is saved reloads forever where it
  cannot be saved.** The demo filled its store, waited on IndexedDB and
  reloaded onto it: WebKit took from 6 seconds to never to save, and a
  Chrome with a broken IndexedDB or a full localStorage filled and reloaded
  without end (2026-09-30). Carry state over a reload in storage that
  answers at once (the demo uses the tab's sessionStorage), and let a fill
  and reload happen once, then say what failed.
- **A fresh git worktree on this PC checks out CRLF; the hosted site is LF.**
  `core.autocrlf` puts a carriage return before every line break in a new
  checkout, so a check that reads a page's source with a bare `\n` in its
  pattern fails there and passes on Pages. The boot check in `_smoke.html`
  failed nine apps that way in a clean worktree (2026-10-05) and passed 142
  of 142 once checked out with `core.autocrlf=false`. Write source-reading
  patterns with `\r?\n`.
- **A board that redraws on every store write wipes a box mid-typing.**
  The home screen rebuilt every card on any write or resize, so STICKY lost
  the words typed after its own half-second save (2026-10-07). A page that
  redraws from `Rec` must wait while a text box it drew has the caret, and
  redraw when focus leaves (`redrawHome` in index.html).
- **When the folder holds unfinished work, review and build from a clean
  worktree.** `git worktree add --detach <scratch> HEAD`, run
  `tools/safari-check.py` there, and `py -3 <scratch>/tools/build-client.py
  <client folder>`: the build's ROOT is the script's own repo, so it ships
  exactly what is committed. Park unfinished app work on a branch, not in the
  folder, or every other session's client build refuses the dirty tree
  (KITCHEN's fill work, branch `kitchen-fill`, 2026-10-05). Without the
  client folder named, it builds beside the scratch copy, not into
  `Downloads/Motherbase-Client`. Check out with `core.autocrlf=false`.
- **His newest rows are one command away.** `desktop/Backup.exe`, run by
  hand, writes today's backup file once live sync has caught up (well
  under a minute). A session reading his data mid-day runs it rather than
  trusting last night's file: on 2026-10-06 the 4am file was missing
  1,055 rows he had synced since.
- **A drag that listens on the element it lifted dies when a redraw
  replaces that element.** A sync landing mid-drag redraws from `Rec`, the
  old node is gone, the release is never heard, and the ghost stays on the
  page for good (COACH's box, 2026-10-08). Put `pointermove`/`pointerup`/
  `pointercancel` on `window` for the length of the drag and remove them on
  release. Since 2026-11-16 a new pointer drag uses `Mobile.drag`, which
  does that and always ends once (drop, tap or cancel: a cancelled pointer,
  blur, hidden, Escape, an unheard release); BLOCK and the home screen use
  it, and a board asks `Mobile.dragging()` before redrawing.
- **Anything that measures itself while built off the page measures 0.**
  An app that builds columns detached and appends them after (COACH past
  1560px) hands a shared component a box with no width, so it cannot
  scroll or size itself. `range.js` opened on its first day that way
  (2026-10-08) and now re-places itself on its first real width; anything
  else that reads `clientWidth` or sets `scrollLeft` while building needs
  the same.
- **`Rec.get` hands back the PAYLOAD, not the row.** `Rec.get(type, date,
  key)` returns a copy of the payload or null, so `Rec.get(...).payload` is
  always undefined and an edit guarded on it silently does nothing. STATUS's
  Food table was written that way and its edits and renames never saved
  until a typing test caught it before the push (2026-10-08).
- **A save-on-leave timer per blur stacks when keys come fast.** A row that
  saves on `focusout` after `setTimeout(0)` ran its save once per box left,
  and with quick Enter presses every timer found the caret already gone and
  logged the same meal five times (STATUS Food, 2026-10-08). Keep one pending
  timer per row (`clearTimeout` first), and mark a row saved once it is.

- **A frame inside a container a page empties and redraws reloads every
  time.** Taking an iframe out of the page, even to put the same element
  back, throws away everything in it. The home screen redraws its grid on
  every store write, so its app cards keep their frames in a layer outside
  the grid and lay each one over its card after a draw (`placeCards`,
  2026-10-13). Anything that frames an app inside a redrawn list needs the
  same.
- **An edit can rewrite a file's line endings, and the commit then changes
  every line.** STATUS 1.0.71 went out as 18,967 changed lines for a 7-line
  fix: the file was CRLF and the edit wrote it LF (2026-10-13), which would
  have conflicted on every line with any other session's STATUS work. Read
  `git diff --stat` before committing; a count far past what you changed is
  this. Put the endings back before committing, never after a push if it
  can be helped.
  The usual causes here (2026-10-18): Python's `open(p, 'w')` on Windows
  writes CRLF, and Git Bash's `sed -i` writes LF. Patch files in binary
  (`'rb'`/`'wb'`) and keep whatever ending the file already had.
- **An entry animation that starts see-through never plays on a page that
  is not being drawn**, and the content sits invisible on its first frame
  (the Browser pane when hidden reported `currentTime` 0 for good). TRAIN's
  day slide and COACH's client fade take their class off on a timer
  (600ms) as well as on the animation's own end (2026-10-18).
- **"It still does the old thing" is first a question of which build that
  device runs.** Every device's `device` row carries `v`, the version of
  each app it last opened; read it in the nightly backup before reading
  code. Tom's iPhone TRAIN app was on 1.0.61 three days after 1.0.62
  shipped the fix he said was missing (2026-10-18).

- **A fact the suite shows in two places must be read by one rule.** A dose can be a STATUS reading, a journal line or a BLOCK tick; HOME's HALF-LIFE card learned the line and the tick and STATUS's tile did not, so the same day read 10g on one screen and blank on the other (2026-10-30). `shared/dose.js` is now the one reader. When a fix teaches the suite a new way to record a fact, put it where every screen that shows the fact reads it, and check each screen.
- **A set's weight is not "heavier is stronger" and is not always above zero.** An assisted lift's weight is help (less is stronger) and any lift can be logged below zero (-20 on a pull-up is help) since TRAIN 1.0.83 and 1.0.85. A reader of TRAIN's `set` rows compares `TRAIN.wk` (help negated) and asks `TRAIN.weighed(s)`, never `kg > 0`, and gets volume from `TRAIN.load` (bodyweight plus or minus, null with no weigh-in). COACH (`loadOf`, `goesBelow`) and SHEET copy the rule; range.js, HOME and any widget reading sets need it too (2026-11-16).
- Commands run from the Claude app see a frozen copy of `%LOCALAPPDATA%`, not the live one.
  A scheduled task's state there (RECEIPTS `seen.json`) reads weeks stale from a Claude
  session; check the task's own `status.json` or Task Scheduler's last run instead.
- **`build-client.py` empties the client folder before copying, and a locked file stops it halfway.** A file open elsewhere (`shared/icons/ragnarok/form.png`, 2026-11-16) threw PermissionError with 422 client files already deleted. Nothing was committed: `git checkout -- .` in the client folder put it back and the second run passed. Read `git status` in the client folder after every build; a list of D lines is this.
- **Committing your hunks around another session's, check what landed.** `git apply --cached --unidiff-zero` of a hand-split `-U0` patch put a two-line comment 100 lines from where it belonged (2026-11-16, HOME 1.0.113). After applying, `git diff index.html` must show only the other session's lines; anything of yours there landed wrong.
- **`Rec.ready` is not the whole store.** After 2.5 s it fires on
  localStorage alone if IndexedDB is slow, and with the desktop programs
  sharing one store it was slower than that: every caught-up nightly backup
  on 2026-11-16 saved 4,700 rows of 26,000. Anything that must see every row
  waits on `Rec.need()` and then `Rec.whole()` (`shared/CLAUDE.md`, Ready is
  not whole).
  So does anything that writes because it found NOTHING (seeding starters,
  standing in a missing row): on an iPad's full Safari store TRAIN seeded
  120 starters onto a COACH client and blanked 66 lift names that way
  (2026-12-11, TRAIN 1.0.105, `TRAIN.whenWhole`).
- **A big single-file app can already hold the name you pick.** HOME's `const BKEY` clashed with the backup key 2000 lines further down and the whole page died on a SyntaxError (2026-11-16). Grep `\bNAME\b` before adding a top-level const.
- **A test copy of a desktop program runs on his real screen.** A scratch STATUS.exe's status check took the whole screen mid-test, and two copies each drew an overlay so he saw double (2026-11-16). Switch the check off in a test copy first (`S.set('desk.on', 0)`), close it with `CloseMainWindow` when done, and reopen his real one without `WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS`.
- **WebView2, the engine inside every desktop program, has no speech-to-text.** The browser's SpeechRecognition exists there but never hears anything, so every SPEAK take made in SPEAK.exe had no transcript, and every test passed because the tests plugged in a fake transcript in headless Chromium (2026-11-16). SPEAK.exe now transcribes on the PC with CLIP's faster-whisper (`desktop/SpeakRefine.cs`, `Hear`). Anything that needs a feature of the engine itself (speech, a permission, a codec) is tested once inside the real program, not only in a test browser with the feature faked.
- **Borrowing the suite sheet's classes takes three things.** `mb-veil` and `mb-sheet` start see-through and off screen, so the sheet needs `wide` to sit centred on a desk and `on` added a frame after it is shown; and `mobile.js` and `ui.js` put those styles in only on first use, so call a shared part (`UI.digits` on a spare node) at boot. TOOLS's panel drew invisibly at the page bottom until all three (2026-11-30). Prefer `UI.dialog`; and name a page's own top bar something no card uses (`.top` clashed with each card's header row and drew cards over the sticky bar).
- **An app rule that overrides a shared component must out-rank its STATE classes too.** `mobile.js` centres a wide sheet with `.mb-sheet.wide.on{transform:translate(-50%,-50%)}` (0,3,0), and STATUS's full-window settings, `body .mb-sheet.stwide{transform:none}` (0,2,1), lost to it: the panel sat half off the top left, showing only the end of its last column under a DONE (2026-12-02, STATUS 1.0.124). Name `.on` (or whatever state the shared file adds) in the override, and look at the box after it opens, not before.
- **A redraw from `Rec` must keep every scroll place.** An app that empties
  a box and fills it again puts the box (or the one around it, clamped
  while empty) back at the top, so a click that saves moves him. FORGE,
  KITCHEN, WEALTH and the home screen's body map did (Tom, 2026-12-19: "this
  should never happen anywhere"). Wrap the redraw in
  `Mobile.keepScroll(root, key, fn)`, `key` naming the tab so a new tab
  still starts at the top. A view that snaps to today must count a wheel
  or a finger as him moving away (LOG did not).
- **WinForms `TopMost = true` is ignored from a program that is not in front.** STATUS.exe needed `SetWindowPos(HWND_TOPMOST, SWP_NOMOVE | SWP_NOSIZE | SWP_NOACTIVATE)` too (`Pin` in `desktop/StatusApp.cs`, 2026-11-16).

---

## Current state

One line per app. What was built, watched and left open lives in each app's
own brief since 2026-09-22.

| App | State |
|---|---|
| `index.html` | Home screen: widget grid, app dock, data authority. History in `HOME.md`, read it first. |
| `block/` | Routine builder. Publishes today's plan, owns `rhythm`. Brief: `block/CLAUDE.md`. |
| `arc/` | Mind canvas, skill trees, flashcards. Tom only. Brief: `arc/CLAUDE.md`. |
| `quest/` | QUESTS, the todolist. Client build. Brief: `quest/CLAUDE.md`. |
| `form/` | Lift review. Tom only. Brief: `form/CLAUDE.md`. |
| `status/` | Every daily measure, food, money, the journal, the desktop widget. Brief: `status/CLAUDE.md`. |
| `portion/` | FOODDÉX, the food label bench. Tom only. Brief: `portion/CLAUDE.md`. |
| `train/` | The training log, FitNotes reproduced. Phone. Brief: `train/CLAUDE.md`. |
| `wealth/` | The money app. Tom only, forever. Brief: `wealth/CLAUDE.md`. |
| `log/` | The journal en masse. Client build. Brief: `log/CLAUDE.md`. |
| `cal/` | CAL, every date on one calendar: summaries, events and contexts, and by a pick BLOCK's plan, todos, goals, training, STATUS's figures. Owns no rows. Client build. Brief: `cal/CLAUDE.md`. |
| `style/` | The theme workbench and icon master set. Brief: `style/CLAUDE.md`. |
| `checkin/` | Physique check-ins. Client build. Brief: `checkin/CLAUDE.md`. |
| `speak/` | Talking to camera, measured. Tom only. Brief: `speak/CLAUDE.md`. |
| `system/` | NOTICE, status window pictures. Tom only. Brief: `system/CLAUDE.md`. |
| `mix/` | ELEMENT, the electrolyte bench. Tom only. Brief: `mix/CLAUDE.md`. |
| `coach/` | COACH, Tom's clients in a PC box. Tom only. Brief: `coach/CLAUDE.md`. |
| `loadout/` | TOOLS (LOADOUT until 2026-11-30), tools for changing a pattern; equipped tools are QUESTS todos. Client build, desktop only, also `Personal Design Toolkit.exe` on its own. Brief: `loadout/CLAUDE.md`. |
| `forge/` | FORGE, the program builder. Weeks of days of exercises, sent through COACH to TRAIN. Tom only, desktop only. Brief: `forge/CLAUDE.md`. |
| `receipts/` | RECEIPTS, GCash and bank slips turned into rows; shop receipts and labels are KITCHEN's. Tom only. Brief: `receipts/CLAUDE.md`. |
| `flow/` | FLOW, the day followed on the phone, one press a step: his BLOCK routines, or a chart from BLOCK's Flow tab. Phone, client build. Brief: `flow/CLAUDE.md`. |
| `bullet/` | Not an app since 2026-12-31 (Tom: "remove bullet"). The note an old Home Screen icon opens: sends what was written there, points at STATUS. Stays in the client build. Brief: `bullet/CLAUDE.md`. |
| `review/` | REVIEW, the belief database: claims about training and nutrition, the studies for and against each, every study's shortcomings, a PRESENT mode. Tom only, desktop; read-only on a phone. Brief: `review/CLAUDE.md`. |
| `sheet/` | CHARACTER SHEET. BUDDIES, a creature game played by sets and ticks logged elsewhere, and feats from TRAIN and STATUS as NOTICE windows, with a history; the pixel character is paused. Held out of the client build for now. Brief: `sheet/CLAUDE.md`. |
| `kitchen/` | KITCHEN, the shelf, groceries and receipts, the week of meals and targets and gaps. Client build. Brief: `kitchen/CLAUDE.md`. |
| `calcount/` | CALCOUNT, a Filipino calorie tracker sold to strangers. A guest here, not a Motherbase app: loads nothing from `shared/`, shares no data. Brief: `calcount/CLAUDE.md`. |
| `codex/` | CODEX, Tom's Skool bracket database as a game. Belongs to his SKOOL project, not Main Menu. Tom only, a guest like CALCOUNT. Brief: `codex/CLAUDE.md`. |
| `mathgames/` | MATH GAMES (RECKON until 2026-12-30), mental arithmetic up a ladder. Tom only, a guest like CALCOUNT. Brief: `mathgames/CLAUDE.md`. |
| `library/` | Not an app: Tom's exercise library as data, built by a script and never edited by hand. Brief: `library/CLAUDE.md`. |
| `_template/` | The starter app, and the reference for how a phone-native app in this suite is built. |
| `shared/` | The foundation. `_smoke.html` must pass at desktop and phone width. Every app loads it. |

### Debt and foundation findings

In `shared/HISTORY.md` since 2026-09-24 (from `shared/CLAUDE.md`, moved there from here on 2026-09-22). "Foundation item N" means an item there.

### Installable apps, no longer dead

**Tom, 2026-09-23: "Every app can be installed from Chrome on Android and on
the PC, with its own new icon."** Installable apps were listed as dead here
until that day, for two reasons: they need a web address, and a cached copy
can go stale in silence. The suite is hosted first now (the top of this
file), so the first reason is gone, and the second is `sw.js`'s job.

Every app folder holds a `manifest.json` and four icons beside its
`index.html` (the home screen's at the root): `icon-192.png`,
`icon-512.png`, and a maskable pair with the window shrunk into Android's
round safe area. `tools/make-icons.html` draws them all with the iPhone
pictures; `_smoke.html` fails a page with no manifest link, a manifest that
does not read, or an icon that is not the size it claims. Each manifest's id
is its own folder, so installing the home screen and then STATUS gives two
apps. Opening an app from the installed home screen stays in the home
screen's window, because the whole site is its scope. A new app copies a
manifest and runs `make-icons.html`.

Opening from a folder still works: the manifest link just fails to load, and
nothing reads it but the browser.

**`sw.js`** has answered from the phone's copy first since 2026-09-18, with
the newest code arriving one open later. Tom chose that for speed. Icons, and
any page opened with `?fresh=1` (the home screen's LINKS widget adds it),
come from the network first. See `shared/CLAUDE.md`, Fresh copies.

---

## Working alongside other sessions

Tom runs more than one Claude Code session at once, often one per app. Sessions
cannot see each other. The only things they have in common are this repo, its
git history and the updates each one leaves in `updates/` (below).

Two consequences, both of which have already cost work here:

- **A session works from the copy of a file it read**, which may be hours stale.
- **`CLAUDE.md` is read once, at session start.** A session that began before a
  structural change has never seen it.

**Tom, 2026-12-29: work goes by module, and a module can have two sessions at
once.** "A module can have a big task being done and it can have a separate
thread of all the small asks for that module." This replaces one session per
module (2026-09-22). What keeps the two apart is the next section, Updates.

A module is one of: an app folder; the home screen (`index.html`, `HOME.md`);
or the foundation (`shared/`, `sw.js`, `_review.html`, `tools/`, the root
briefs). A session still works on one module:

- **Read at the start:** this file (loaded for you), the module's own brief
  (`<app>/CLAUDE.md`, or `HOME.md`, or `shared/CLAUDE.md`), and that app's
  section of `DOCTRINE.md`. Nothing else unless the task needs it.
- **Write history to the module's brief, never here.** The root keeps one line
  per app. A new app gets its own `CLAUDE.md` on the day it is built.
- **An app session never edits `shared/` or another app.** If it needs a
  foundation change, it writes the need under "Needs from the foundation" in
  its own brief and tells Tom, and a foundation session picks it up.
- **Work that spans apps names every module it touches at the start** and reads
  each one's brief. COACH, WEALTH and TRAIN are one system; so are STATUS,
  FOODDÉX and ELEMENT.
- **A lesson any app could hit goes in Known traps here.** A lesson only one app
  can hit stays in that app's brief. WRAP asks which it is.
- **A brief is rules, loaded every time; `HISTORY.md` beside it is the diary,**
  read only when working in that corner. When a brief passes about 20 KB, move
  the build stories out and keep the rules.
- **Each session works on its own branch**, or its own worktree on the PC, and
  brings its work to main in small finished pieces. The small-asks session does
  so after every ask, so the big task is never far behind it.
- **Fetch and merge before every push**, never rebase: `git pull --no-rebase`,
  then push. A rebase dies halfway while STATUS.exe or Main Menu.exe is running,
  because Windows locks them.
- **The client build refuses a dirty tree.** `tools/build-client.py` stops and
  names any uncommitted file in an app clients get, because it packages every
  client app and would ship another session's half-finished work. `--dirty`
  overrides it only when the change is yours and finished.
- **Wrap when the module's task is done.** A hook tells Tom once at 200k and
  asks once at 300k; never suggest it otherwise (Tom, 2026-11-16).

- **Look before you write:** a fresh read of the file right before editing it.
- **After a structural change, tell Tom to restart his other sessions.** They
  will not pick up a new or moved brief any other way.
- **Files you did not create** belong to another session mid-task. Leave them
  alone and say so.

### Updates

Tom, 2026-12-29: "when the file is edited, let it add update and context. Let
it timestamp that update."

**Every piece of work that changes a module's files adds one update, in the
same commit:** a new file, `updates/<module>/<date>-<time>-<slug>.md`, with the
time in Manila (`TZ=UTC-8 date +%Y-%m-%d-%H%M`). `<module>` is the app's folder
name, `home`, `shared` for the whole foundation, or `desktop`.

```
updates/train/2026-12-29-0715-rest-timer-sound.md

TRAIN 1.0.112, small asks
Changed: the rest timer plays its sound once, not twice (`restDone`).
Why: Tom heard it twice on his iPhone.
Know: the timer now stops in `stopRest` only. Not tried on the phone yet.
```

A few lines: what changed and where, why, and what the other session must
know. It takes the place of a new `HISTORY.md` entry; a lasting rule still goes
in the brief. The repo is public, so never a client's name, numbers or
anything personal.

- **Never edit or add to an update somebody already wrote.** Write a new one.
  One file each is the point: two sessions adding to one log would clash on
  that log every time.
- **Before editing, and again before bringing work to main:** fetch, merge
  `origin/main`, and read what is new for the module:
  `ls updates/<module> | tail -5`. A timestamp says who was here. Taking in
  main first is what stops one session undoing the other.
- **A clash means both changes are wanted.** Read the other session's update,
  keep both, and test both. Never settle it by taking one whole side.
- **The version number:** after merging, if main's version is the same as yours
  or higher, take main's and add one. Git does not flag two sessions that both
  wrote 1.0.112, so look.

## Commits

One commit per coherent change, one line, naming the area in caps, for example
`SKINS: split theme and colour layers`. No body.

**Every app has its own version.** Tom, 2026-09-14: one app goes three weeks
untouched while another changes three times in a day, so there is no suite
version, only each app's. It is one tag near the top of the app's file:
`<meta name="mb-version" content="1.0.4, 2026-09-14">`. **A commit that changes
an app bumps its version in that same commit:** the last number goes up by one
(1.0.9 becomes 1.0.10) and the date becomes that day. Tom, 2026-09-14: "go by
x.x.1". The first two numbers move only when Tom says. Every app's settings
end with the line, for example "QUESTS 1.0.4, updated 14 Sep 2026", and
`_review.html` fails an app without the tag. All apps started at 1.0.0 on
2026-09-14; ones already bumped that day were renumbered to match. This is not the `?v=` on shared
script tags, which only tells a browser to fetch shared files again and which
the client build stamps by itself.

**Push the main repo after committing.** It is public, so nothing personal ever
goes in it: no bank statements, no health notes, no workbook data. **Rebuild
and push the client copy after every change clients can see** (Tom, 2026-09-17:
*"Features should be at par always."*), and only once `_review.html` passes: a
client push reaches phones in about a minute and can only be pushed over. If it
fails, fix it or leave the client copy unpushed and say so.

Then: `py -3 tools/build-client.py`, commit the generated folder with what
changed and why, and push. Nothing in that folder is ever edited by hand.

A change clients cannot see is one to an app they do not have (`wealth/`,
`arc/`, `speak/`, `system/`, `form/`, `portion/`, `coach/`, `forge/`), to `tools/`, or to
a brief. Those need no rebuild. Building it is fine.

**A change to a desktop program's `.cs` is one clients CAN see** (since
2026-10-28 their copies update themselves). `desktop/build.ps1` makes a new
`Motherbase Setup <date>.exe` every time; commit it with the old one's removal,
then rebuild and push the client copy, and installed copies take it within six
hours. Tom never asks for a new version: the session that changed the program ships it.
