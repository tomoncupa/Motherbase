# SHARED — the foundation (CLAUDE.md)

Governs `shared/` only. The repo-root `CLAUDE.md` governs everything else and
still applies here.

**Every app depends on these files.** A mistake in an app breaks one app. A
mistake here breaks all of them and can lose data. Work slowly.

`THEMING.md`, next to this file, is the contract between STYLE and every app:
every token, what an app may never do, and how to prove it obeyed. It is
binding on the apps rather than on this folder, but change a token name in here
and you have changed that contract for all of them — so read it first.

`STANDARDS.md`, next to this file, is the house style for how the apps feel. It
is binding the same way this file is, and it is written for Tom rather than for
you — read it before changing anything anybody touches. **It binds `train/`,
the phone app, and `status/`, `quest/` and `checkin/`, which are for
everywhere.** Everything else in the suite is a desktop app, and `arc/`,
`block/` and `style/` are desktop only. Set by Tom on 2026-08-22 and
2026-09-14; the top of `STANDARDS.md` says so.

## Files beside the rows (`Rec.files`, 2027-01-01)

A file too big to be a row (a full-size check-in photo, 5 to 10 MB) goes in
`Rec.files` by name, `<type>|...`: `put`, `get`, `del`, `names`, `clear`. Its
own database, read one at a time, on this device only, never synced and never
in a backup. The row it belongs to must read well when `get` answers null.

## The one-session rule

Only one conversation touches this folder at a time, and it does not touch
anything else. App conversations read these files and never edit them. If you find
uncommitted changes in here that you did not make, stop and say so.

After any change in this folder, tell Tom to restart his app conversations. They
are holding a stale copy of whatever you just changed.

## What each file is for

| File | Job | Care level |
|---|---|---|
| `records.js` | The store. Rows, merge, subscriptions. | Highest. Holds his history. |
| `day.js` | One definition of "today" for the whole suite. | High. Everything dates through it. |
| `journal.js` | One journal line: kinds, the day it shows on, typed times, ticking and repeats. Read by STATUS, LOG, QUESTS and the home screen. Since 2026-09-24 `dedupe()` deletes extra copies of a made-once todo (`wealth-bill-*`, `arc-r-*`) found on more than one date, keeping a ticked one else the earliest; runs on `Rec.ready` and at most once a minute from `notes()`, so a device that never opens WEALTH is cleaned too. Since 2026-11-17 `filterShows` is QUESTS's Today filter (`quest.todayFilter`), read by QUESTS and HOME's NEXT card. | High. It writes STATUS's `note` rows. |
| `dose.js` | How much of a tracked thing was taken, and when: readings, food, journal lines and BLOCK ticks, by a HOME HALF-LIFE tracker's rules. HOME's card and STATUS's tiles both read it (2026-10-30). A meal counts at the time typed on it (`at`), else when logged (2026-11-09). Eight `dose:` smoke checks through a stand-in store. | Medium. Two screens read it; it writes nothing. |
| `fit.js` | When he got up, what is planned, and the day's routines timed around both. BLOCK's Day and the published plan everything else reads. Rules: `block/CLAUDE.md`, 1.0.52. |
| `grade.js` | The day's letter: every pillar's ladder and the average, read from STATUS's settings (`status.pillars`, `standards`, `targets`, `kcalDir`, `countCal`). STATUS's `dayScore` and HOME's DAY PLAN card both ask `Grade.day` (2026-11-03). Since 1.1.0 (2026-11-04) `Grade.stepPlan` splits the steps left to S over DAY PLAN's walks still to come, after the passive steps still to come (`lifeos.steplan`), and `Grade.toS` says how far each pillar is from its S; STATUS's widget and DAY PLAN read them. | Medium. Two screens read it; it writes nothing. |
| `goals.js` | A QUESTS goal's week: the call (On track, Adjust, Off track from days since a linked task was done, 7 and 21), his own call per week (`marks`), the last 6 weeks' counts, "Day X of Y", and the one fix (`next`). QUESTS's Goals screen and HOME's THIS WEEK card both ask it (2026-11-16). `mark` and `toToday` are its two writes. Since the same day a goal may be fed by data (`aim.src`: TRAIN sessions a week, a lift's estimated 1RM, a STATUS measure, a BLOCK habit's days a week), read with TRAIN's counting and warmup rules. Six `goals:` smoke checks through a stand-in store. | Medium. Two screens read it; it writes only on a press. |
| `chapter.js` | A new chapter (Tom, 2026-11-16): `chapter` rows `{name, start, from, t}`, undated; a chapter runs until the next starts, like a TRAIN block. `from[app]` is the day that app counts from (before `start` is allowed, `'all'` keeps everything). `Chapter.from(app)` is what an app reads; `Chapter.APPS` lists the apps that read from a new chapter, and the New chapter sheet offers only those: QUESTS, STATUS (1.0.98, its rank and days-hit counts, from the later of the chapter and its fresh start) and BLOCK (1.0.26, streaks, habit streaks and anything owed). TRAIN does not: it counts in training blocks (Tom, 2026-11-16). An app that adopts it adds its one line to `APPS`, a foundation edit Tom approved for this. Two `chapter:` smoke checks. | Medium. It moves where counting starts; it deletes nothing. |
| `muscles.js` | `Muscles.trained(Rec)` (0.2.2, 2026-12-29) says what was trained on each day, for LOG's and HOME's calendars. The master list (Tom, 2026-11-16): which muscles a movement trains and how much, a share 0 to 1 per muscle (chin up Biceps 1, Lats 0.8, his call; 1 and 0.5 from Pelland 2025, the rest judgement). `Muscles.of(name)` gives `{rule, share, main, group}`; first matching rule wins, so a specific name sits above the general one. `norm` spells out shorthand (SLDL, RDL, OHP...) and strips machine brands (LGNDRY alone matches nothing). `PREHAB` rules file under TRAIN's Prehab group. `Muscles.forLift(name, own, tag, group, also)` is the one order every app reads a lift by: its own `exercise.mus`, FORGE's `ftag.mus`, the list, its TRAIN group. TRAIN (`musOf`, 1.0.91) and FORGE (`musShare`, 1.0.6) ask it; COACH shows a client inside TRAIN, so it agrees. `slotOf` colours a muscle by region. 2,909 name variants and his 337 lifts tested in Playwright; four `muscles:` smoke checks. | Medium. Counting only; it writes nothing. |
| `e1rm.js` | The one estimated 1RM (decision D4, 2026-11-18): Brzycki, `kg x 36 / (37 - reps)`, reps in reserve added when the set carries them, reps counted at most 12. `E1RM.calc(kg, reps, rir)`, `E1RM.weightFor(one, n)` for a rep-max table. TRAIN (`TRAIN.e1rm`, its calculator), HOME's recovery map, COACH and `goals.js` all ask it; before it HOME and COACH used Epley. FORM's comparison of several formulas is a different job and stays. Computed on the fly, never stored, and not the record rule. One `e1rm:` smoke check. | Medium. Every 1RM on screen moves with it. |
| `muscle-key.js` | One key over every muscle list (decision D3, 2026-11-18): for each of the 27, its FMA ID where Wikidata confirms one (null for groups and parts, `part` lists the named muscles), heading, HOME body-map part, Automagic Calculator group, and the AnaTOMy ids (`data/muscles.json` and the 66-muscle body model) that roll up into it. HOME's body map reads its parts and big muscles from it (`homeMap`, `HOME_BIG`). Automagic and AnaTOMy are mapped here, not edited. Two `muscle key:` smoke checks, one pinning HOME's old hand-written map. | Low. HOME's map reads it; it writes nothing. |
| `flow.js` | A day planned as branches (Tom, 2026-11-17, from BLOCK): `flow`, `fbox`, `farrow`, `fwalk` rows; where he is (`here`), every way out, `reach` (step, tick for a green box, STATUS entry via `Journal.add`, with an undo), times ahead from arrow gaps, counts, look-back, `noWayBack`, the floor (`floorMet`, read by BLOCK's streak) and the sleep suggestion from STATUS's `sleep` reading. BLOCK's Flow tab, HOME's FLOW card and STATUS's widget all follow it. Since 0.2.0 (2026-11-18) `Flow.card(host, {fid, quiet, onPick, empty})` is the travel card HOME's FLOW card and the FLOW phone app draw: where he is on top, two levels below, travel to look, I'M HERE reaches every block on the way; its CSS is injected once (`mb-flow-card-css`, classes `flc-`). Since 0.3.0 blocks keep the golden ratio and `Flow.fit(el, max, min)` shrinks words to fit (BLOCK's chart uses it too); `Flow.note(fid, text, kind)` writes a STATUS bullet and keeps it on the walk's last step (`n`), shown in the top block. 0.3.1: `Flow.sample('day' | '2020')` makes a sample flow (the day starts at How did you wake up?); `Flow.note` writes an Entry stamped with the minute it was typed. 0.5.0 (2026-11-19, Tom: "Travel should be from top down", "just show the next set of options", lines like his 2020 chart): the card is the block he is at on top (a gold point before the day starts) and every way out below it, one trunk down the left branching right with arrowheads, no arrow words, no "you are here", BLOCK's plates; pressing a way IS reaching it (Undo), the block flies up and the next ways drop in. Looking ahead, I'M HERE, crumbs and level two are gone. 0.6.0 (2026-11-24, Tom picked A+B+C then D): `Flow.free(fid, text)` is a step with no box (`free` the words, a STATUS Entry, Undo); `active`/`here` answer `free` and `left` (the block he left) and `here().ways` are `waysBack`: the block he left's ways out, what followed these words before (`frees`), the nearest floor block not done today, each with `why`. `Flow.offers` (three times in 30 days), `takeOffer`, `dropOffer` (`block.flowNo`) feed BLOCK's dashed boxes. The card draws an off step as a gold-dashed top block. 0.7.0 (2026-12-31): `Flow.MINE` is today's published BLOCK plan as a flow with no rows but its `fwalk` (never in `list()`); a drawn box ticks the plan's block of its name (`acts`), since BLOCK reads `brush-teeth.morning-routine` and not `brush-teeth`; a step keeps what it ticked (`k`); `Flow.find` matches words to boxes; `Flow.card` takes `back` and `when`, which only FLOW passes. Seven `flow:` smoke checks through a stand-in store. | Medium. It writes ticks and journal entries on a pick. |
| `skins.js` `skins.json` | Themes, and the colour layer on top. | Medium. Cosmetic but wide. |
| `mobile.js` | The touch layer: sheets, swipes, keyboard, back stack, haptics, safe areas. | Medium. Every app's feel. |
| `motion.js` | Screens rising, rows sliding, ticks popping, failures shaking, in every app. Fetched by `mobile.js` after load. | Low. Without it nothing moves and all still works. |
| `sound.js` | Sound themes and instruments, synthesised. | Low. |
| `ui.js` | Snackbars, dialogs, menus, switches, the Settings panel. **Build app screens out of these, never a private copy of them.** | Medium. |
| `icons.js` | The icon master set: ~60 drawings carrying ~165 buttons, plus the packs. A drawing may have a part drawn solid (`SOLID`, since 2026-10-21 for TRAIN's five record symbols, roles `pr-*`); a theme or pack that redraws that drawing drops it. | Medium. Every button in the suite. |
| `io.js` | Backup, restore, spreadsheet export, and the Share picture panel (`IO.share`). | High. It is the safety net. |
| `chart.js` | Every chart in the suite. Axes, a readable scale, and marks. **Draw a chart with this, never by hand.** | Medium. |
| `import.js` | Bringing in an outside spreadsheet by shape: ticks, weigh-ins, foods, money out. | High. It writes rows many apps own. |
| `health.js` | Answers "is my data okay". | Low. |
| `demo.js` | The DEMO's made-up person and its DEMO tab. The storage switch itself is the first thing in `skins.js`. Fetched only in the demo. | Low. It writes only inside the demo's own namespace. |
| `report.js` | Each device's own `device` row: when it was seen, live sync, app versions, its last errors. Fetched by `io.js`, which also catches boot errors until it lands. | Low. It writes one row per device. |
| `phone.js` | What the iPhone's Shortcut sends (2026-11-16): claims each parcel in LIVE SYNC's `phone/<code>` inbox and writes `ev` steps and sleep, `pplace`, `papp`; draws YOUR IPHONE under LIVE SYNC. Needs `Cloud.db()` (cloud.js 0.2.8) and the `phone` rule in `CLOUD.md`. Eight `phone:` smoke checks drive the reader with no database. | Medium. It writes STATUS readings. |
| `claude.js` | The CLAUDE panel, added 2026-10-04: a gold tab in Main Menu.exe only (the window injects it; without `chrome.webview` it returns). Ask about the rows, or log by talking. Hands claude.exe a slimmed copy of every row as files; applies Claude's writes here (Journal.add, Rec.set for new rows, Rec.patch for changes), each with Undo; ticks Training after sets like TRAIN.assertTick. Never writes `device`, `setting`, `skin`, pictures or `brief`. 1.1.2 (2026-11-16): a `note` todo may carry `due` and `aim` (an aim that exists), and the prompt has "Planning a week" for THIS WEEK's PLAN WITH CLAUDE. 1.1.0 (2026-11-04): `MBClaude.ask(text)` opens the panel and asks, for the home screen's Plan the day; two more writes, `plan` (one DAY PLAN time, the card's own row shape) and `steps` (`lifeos.steplan`, the one setting it may write), both with Undo. | Medium. It writes rows on what Claude says, each shown with Undo. |
| `boot.js` | The start screen on the home screen and the phone apps. | Low. Writes nothing but one sessionStorage flag. |
| `_smoke.html` | 424 checks over all of it. | Run it every time. |
| `THEMING.md` | The contract the apps obey. Changing a token name changes it. | Read before renaming anything. |

## Rules

1. **Never break the API an app already calls.** Add, do not rename. Every app
   in the suite is calling into these.
2. **`records.js` is append-thinking.** Rows are addressable and merge by
   `updated_at`. Any change that makes state whole-document again is wrong,
   whatever it saves in code.
3. **Plain `<script src>` only.** No modules, no imports, no build step. It has to
   work opened from a folder.
4. **Every colour is a token.** No hex in `ui.js`, ever. Use the skin tokens with a
   fallback so the file works before a skin is applied.
5. **`_smoke.html` must pass before you commit.** Add checks when you add
   behaviour; the count only goes up. Run it in a window with a real height —
   several checks measure geometry, and a zero-height pane reports a false
   failure on the sheet check.
5a. **A chart is drawn with `chart.js`, not by hand.** Added 2026-09-06 after
   a survey found 22 charts across four apps, four of them working out their own
   scale in four different ways, and exactly one app drawing a gridline. A
   hand-rolled chart gets no axis unless somebody remembers to write one, and
   the same three bugs kept being fixed separately: a scale landing on 197 and
   203, a drawing that grows taller as its box grows wider until it pushes
   everything else out, and a "time axis" that is the first date and the last.
   Since 2026-09-14 every chart in the suite is drawn with it, and it does
   more than axes. Tom: "Graphs must be useful and feel cool, they must convey
   data quick." So a chart leads with `Chart.header` (the number and what
   changed, in words), draws at its box's real size through `Chart.mount`,
   marks its latest value with `c.end`, lights one bar and quietens the rest,
   and lets a finger or mouse drag across it with `c.scrub`. Part of a whole
   is `Chart.pie` (every slice keyed, six at most, pointing says a slice) or
   `Chart.shares`, ranked bars. Two scales on one plot is two charts.
5b. **An app screen is built out of `ui.js`, not beside it.** `UI.row`,
   `UI.field`, `UI.toggle`, `UI.segmented` and the `.mb-group`, `.mb-swatch`,
   `.mb-opt` classes. A private copy of a component inherits nothing: not the
   current theme, not the next fix. STYLE was built the wrong way round once and
   had to be rebuilt.
6. **`mobile.js` loads before `ui.js`.** It owns the sheet, the button and the
   press states; `ui.js` checks whether it is there and falls back to the old
   desktop dialog if it is not. Two definitions of the same class is how one of
   them silently wins.
7. **The kernel is copied into three apps.** Edit the copy in the root
   `index.html`, then run the sync script, which asserts all copies are identical.
   Never hand-edit a copy.

## The coach shelf in `cloud.js` (2026-09-23)

Added from a COACH session, which the one-session rule above would normally
forbid; Tom asked for it in that session and it is one commit, so it reverts
alone. `CLOUD.md` is the long version.

`Cloud.send`, `Cloud.waiting`, `Cloud.took` and `Cloud.who`. One shelf,
`drop/coach`, where a client leaves a parcel and Tom's COACH takes it. Three
things about it that are load-bearing:

- **The database enforces it, not this file.** The rules let a signed-in person
  write to `drop/coach/<their own uid>` and nowhere else, and let only the
  coach read or clear the shelf. Nothing here is a security check and nothing
  here should start pretending to be one.
- **These four work in a FRAME**, which the row sync deliberately does not: the
  sync holds one socket per document, and this holds none. It is one read or
  one write on a button press, through `account()`, and then it is over.
- **A parcel is not a row.** It never goes through `Rec.merge` on the way up
  and the shelf is not a place data lives. The app that takes it turns it into
  rows and clears it.

**Untested against a real database.** Nobody has signed in. Fifteen `shelf:`
checks in `_smoke.html` (2026-09-23) drive the real `send`, `waiting` and
`took` against a database held in the page, through `Cloud._probe`, which
swaps only the account the shelf asks for. They were watched failing with the
sort reversed. They also cover the 2MB cap at its exact edge, reading never
clearing, `who`, and all four run in a frame holding nothing but cloud.js.
What they cannot prove is the rules; only a real sign-in does.

## Fresh copies (2026-09-23)

Tom's phone kept the old app icons, so there are two changes to `sw.js`. An icon
picture (`shared/icons/*.png`) is always fetched from the network first: iOS
asks for it only when a shortcut is saved, so the phone's copy only ever
handed back the old picture. And `?fresh=1` on a page address makes the next
20 seconds network first; the home screen's LINKS widget puts it on every
address it hands out, and `mobile.js` takes it off the address bar so a saved
shortcut is the plain address. The icon link's address ends in `?t=<ms>`,
new every load, because iOS keeps an icon by its address. Watched with a file
changed on disk between fetches: an ordinary open got the old copy, an icon
and a fresh open got the new one, and the kept copies had no `?t` or `?fresh`
in their addresses. Not yet watched on the iPhone.

**UPDATE NOW** (2026-09-30): the version line at the foot of every app's
Settings IS the button (Tom: "Make the version line the update button"),
`button.mb-version`, drawn as the plain line, `mb-tap` for the thumb.
`UI.update()` posts `{mb: 'refresh'}` to the worker, which fetches every kept
file again and answers how many changed (ETag, else Last-Modified, else
length); the top window then reopens with `?fresh=1` and says "Updated. N
files were newer." A worker too old to answer is given 20 seconds. Watched in
headless Chromium on QUESTS: old copy kept, one press, new copy running. The
Browser pane cannot register a worker at all, so test it with Playwright.

## Catching up (2026-10-18)

Tom's iPhone TRAIN app ran 1.0.61 on 2026-10-18 while main had 1.0.68, and he
hit the Copy Past Session fixed on the 15th. Its device row stopped on
2026-10-15 17:34 Manila: one page booted then and, most likely, was RESUMED
for three days, never opened. A resume fetches nothing, so the
one-open-late refresh never ran. Not proved on the phone; it is the one
story that fits the device row.

- **`check`** (sw.js message, asked by `mobile.js` `catchUp`): the top page
  sends its address and every file it and its frames loaded, with when
  (Resource Timing). sw.js answers the files whose kept copy changed after
  that moment, and the `mb-version` on the network's copy of the page.
  Either one means old code. Asked 1s after `load`, and on a resume after
  `Mobile.freshGap` (15 minutes) hidden or a page-cache restore, where it
  first asks the network for every file itself.
- **The reopen** is an ordinary reload since 2026-12-30, onto the copies the
  check has just kept. It was `?fresh=1`, which fetched all of it a second
  time: 1.3 s against 0.07 s on a 250 ms connection. Only if he has not
  pressed a key or touched the page since it opened or came back, only
  within 8s of asking, at most once a minute per tab. It toasts "Updated to
  1.0.68." (`mb.updated` = `auto`) and leaves why in sessionStorage
  `mb.catchUp`. Touched: nothing moves, the newer copy is already kept, and
  the next open or long resume has it.
- **A kept file is refreshed `LATER_MS` (1.5 s) after it is handed over**
  (2026-12-30), so the network never competes with the page drawing.
- **CHANGED** is a cache of its own, `mbmeta`, address to time, written only
  when the network's copy differs from the kept one BY CONTENT. GitHub Pages
  restamps every file (ETag and Last-Modified) on every push of anything, so
  a stamp says nothing; UPDATE NOW's count went to content the same day. A
  fresh open records nothing: it was handed the network's copy.
- **Every kept-copy write is inside `waitUntil`.** Until then the write ran
  loose after the event finished; WebKit may stop a worker then.
- **Every answer is `Cache-Control: no-cache`.** A kept copy carried
  GitHub's max-age=600, and the browser's memory cache handed it to the next
  page without asking the worker: watched in Chromium AND WebKit, where a
  shared-file push never reached three opens in a row.
- **Exact address first**, then the path ignoring the query: by path alone
  the FIRST copy kept wins forever.
- `tools/sw-check.py` serves the repo the way Pages does and drives TRAIN
  through pushes, opens and resumes, in WebKit and headless Chromium. 10 of
  10 both; `--head` runs the last commit's files (4 of 10). Eleven
  `catch-up:` smoke checks run the real sw.js against a stand-in cache.
- Still only proved in Playwright. iOS's resume and `visibilitychange` are
  the phone's to show.
- **An app frame asks for itself** (2026-12-19). Every app on the home
  screen is a frame made when it is first opened, after the top page's one
  check, so FORGE ran 1.0.7 in the Main Menu three days after 1.0.8. Now
  `offline()` runs `catchUp` inside a frame too, only when the top page is
  the suite (it has `Mobile`) and not a `_` page, and the reopen reloads
  only that frame. `mb.autoAt` is kept per page path in a frame. Watched in
  headless Chromium on a copy served on localhost: the old file stayed on
  1.0.8; the new one reopened the FORGE frame onto 1.0.9 1.1 s after open.
- **Ctrl+R and F5** (2026-11-16, Tom: "why do we have to open twice?"): a
  plain reload is one more open to sw.js and got the kept copy, and
  STATUS.exe has the browser's reload key off. `mobile.js` `wireReload` now
  catches the key in every page and frame and reopens the top page with
  `?fresh=1`. sw-check's 11th step; the old code fails it.

## Live sync waking up (`cloud.js` 0.2.7, 2026-10-18)

The iPhone TRAIN app sent three sets on 15 Oct (09:34 to 09:40 UTC) and
nothing after; 8 Oct the same, when Tom saw the dot green and nothing reached
the PC. Its device row said "starting" because `report.js` wrote it once, 5s
into the open, before live sync had signed in and read the sets: a snapshot,
not the fault. The fault: a socket that dies while the phone sleeps between
sets can leave Firebase saying connected, a write is never answered, and
`pushing` stays set, so every later push is skipped as "one already going".
Nothing is lost (the boundary moves only on an answered write); it goes on
the next real open, which a resumed page never has.

- **`revive`** drops and remakes the connection (`goOffline`, `goOnline`):
  on coming back after 30s hidden, on the browser's `online`, and when a send
  has waited 60s (`stuck`, every 15s). Firebase resends its unanswered writes
  on the new socket; the drop makes `onConn` read the cloud again first.
- After 180s a send is given up (`pushGen`) and the next sends from the same
  boundary. A first read that never answers is asked again after 60s.
- `stop()` now clears a send in flight: one stuck send used to block every
  push after a restart in the same page too, and broke five rig checks.
- `Cloud.state().revived` and the device row's `revived` say the last remake
  and why. The device row is written again on every live sync change and on
  coming back, not only 5s into an open.
- Four `live sync waking:` smoke checks drive a stand-in database that never
  answers until remade; the old cloud.js passes only the symptom check.
- Not watched on the iPhone, and the zombie socket is the story that fits
  the rows, not one seen on the phone.

## `creatures.js` 0.2.0: dot art, all 151 (2026-09-23)

Tom pointed at a page of bead patterns and said to pull the Pokémon from it.
The ten hand-drawn ones are gone; every Pokémon of the first generation is
here as pixel art, read off those grids cell by cell in the browser.

- **The API did not change.** `draw`, `canvas`, `name`, `keys`, `pick` and
  `list` all keep their shapes, so CHECK IN and COACH were not edited. They
  are the only two files that load this.
- **A sprite is two strings**, its own palette and a run-length picture. One
  shared colour table was tried and thrown away: 921 distinct colours across
  the 151, and squashing them small enough to index with a single letter
  flattened the shading that tells one orange Pokémon from another.
- **82KB, and only those two apps pay it.** Worth checking before adding a
  second generation.
- **Smoothing off is the whole trick.** Each sprite is painted once at one
  pixel per cell and kept, then blown up with `imageSmoothingEnabled` false.
  Turn that on and it is a blurry mess at every size.
- **Old keys still work.** The keys are the English names, so `pikachu`,
  `eevee` and the rest that rows already carry are the same Pokémon, and
  LEGACY still maps an old animal pick.

## Install files (2026-09-23)

Every app folder has `manifest.json` and `icon-192.png`, `icon-512.png`,
`icon-maskable-192.png` and `icon-maskable-512.png`; the home screen's are at
the root. `tools/make-icons.html?port=<n>` with `py -3 tools/save-icons.py <n>`
draws them all with the iPhone pictures (8920 is often taken by a dev server).
A maskable window is 64% of the square, so its cut corners sit inside
Android's 80% circle. Five `install:` smoke checks read the app list from
`Icons.ROLES`, so a new app is checked without editing them. The offline
cache serves a stale `index.html` for one open, so run them with the service
worker cleared or the page can look unlinked.

## Testing

```
py -3 tools/serve.py 8811
```

No-store on every file, so no run is of a stale copy (2026-09-30: five
failures on an hour-old io.js and skins.js). Open it as `localhost`, not
`127.0.0.1`, when a service worker must register.

Then open `http://127.0.0.1:8811/shared/_smoke.html` in a browser and read the
result. Drive the real apps too: a green smoke test does not prove the apps still
work. Clean up any test data you write, and stop the server when you are done.

`node` is not installed here. Do not reach for it.

## Where the bodies are buried

- A literal closing script tag inside inline code ends the script element, even
  inside a comment. It has already silently truncated three apps.
- Anything flagged `custom` passed to `Skins.apply` is persisted, so a live preview
  must not be flagged custom.
- An app that computes its own "today" will disagree with `day.js` between midnight
  and the day-start hour. BLOCK did exactly that.
- `localStorage` is roughly 5MB. `health.js` warns at 3MB. Rows are small but the
  tick log only grows.
- **An animation that starts on `requestAnimationFrame` never starts in a tab
  that is not compositing.** A sheet opened that way stayed parked off the
  bottom of the screen with no way back. Force the layout with `offsetHeight`
  and set the class in the same tick instead.
- **A row key built from the clock alone is not unique.** Two rows created in
  the same millisecond derive the same row id, and the second silently replaces
  the first. Add a counter.
- **`Icons.svg()` takes a ROLE, not a drawing name.** `gear` is a drawing; the
  button is `settings`. Passing a drawing name returns an empty string rather
  than throwing, so it looks like nothing happened.
- **`UI.confirm` is `(question, detail, opts)` and returns a promise.** Calling
  it with an options object renders `[object Object]` and never runs the action.
- **The browser caches a changed shared file hard.** Every test this session
  needed a new port. Apps carry `?v=N` on their script tags; bump it when you
  change something here, or the app will not see it.
- **The sheet mirror's settings merge on save, so a deleted key comes back.**
  `IO.mirror.set` writes through `msave`, which merges `pushed`, `seen` and
  the other boundary maps with what is on disk. Deleting a key from `seen`
  does nothing; set it to `''` instead. A smoke check that deleted its own
  mark passed once per device and failed every run after (2026-09-15).
- **A mirror check has to put the mirror back, and two of them read marks they
  never set.** Found 2026-09-23. `mirror: a link that has NEVER answered is the
  user's problem` and `mirror: an emptied push stamp is not proof the sheet ever
  answered` both ask what the app says when a link has never worked, and
  `neverAnswered()` answers off two marks: `sheetV`, and any per-app push stamp.
  Neither check cleared the stamps, and a check further up the file pushes as
  `status` and leaves a real one behind, so the answer depended on the run
  order. Served on a port that had never been used they failed, 326 of 328,
  with io.js correct; on a port with prior history they passed. They clear
  every mark themselves now.

  The second half is worse and was found on the way. Every teardown in that
  section wrote `url: ''`, which on a real device is the sync link Tom pasted,
  and `_review.html` runs this file — so a review silently unlinked his sheet
  on that device. Watched both ways: with the old file a pasted link was gone
  after one run; with the new one the link, the `sheetV` and a real `status`
  stamp all survive. `mirrorSnap`, `mirrorBlank` and `mirrorPut` sit at the top
  of the mirror section, and `mirrorPut(MIRROR_WAS)` closes it. Use them for
  anything new in there.

- **A smoke check must never step back through history to tidy up.**
  Inside `_review.html` the smoke page is a frame, and a frame's history
  steps are the whole tab's, shared with every frame the review opened. The
  back stack check's `history.go(-3)` walked the review itself back a page
  once (2026-09-25). Push spare entries and leave them.
  **And push one before the first back, in WebKit.** A framed page's own
  load gets no history entry there, so one push and its back already step
  off the page, to the frame's `about:blank`: the review lost its smoke
  tally that way from 2026-09-30 to 2026-10-25. Probed by wrapping
  `history` in every frame (Playwright `add_init_script`) and logging into
  `top`, since WebKit sends no console messages from frames. An app in the
  home screen's frames could hit the same in Safari: not checked.
- **Nothing between a tap and a focus() may wait.** iOS raises the keyboard
  only for a focus made while the tap is still being handled. `Mobile.actions`
  ran its item 60ms late until 2026-09-30, so every menu item that opened a
  typing box (KITCHEN's Count, Change amount, any Rename) showed a caret and
  no keyboard on the iPhone. Items run inside the tap now, a `focus: true`
  sheet focuses as it opens, and `UI.focusSoon` already did. Two smoke checks
  read the focus at the end of the tap itself. Not yet watched on the iPhone.
- **A run that leaves the page mid-way leaves its test rows behind, and the
  fast-half check then fails.** `rec: a full fast half` moves the oldest-dated
  rows first and expects exactly its own two; leftover `smoke-<n>` rows dated
  1899 from an aborted run get counted too. Clear `mb.r.local|smoke-*` keys
  on that test origin and run again before suspecting `records.js`.

## `range.js` 0.3.1: the painting (2026-09-25, one picture 2026-09-26)

Tom, 2026-09-25: "I want my painting visualizer perfectly working, and
interchangeable", with three prints. 2026-09-26: "I dont want to have
blocks, sets, volumes, sessions all different in the visualizer. And trees
should be ON the mountains."

- **`Range.mount(box, data, height, opts)`**; `opts` is `{print,
  volume(kg) → text, onChange({print})}`. The caller keeps the print (TRAIN
  `train.rangePrint`, COACH `coach.rangePrint`) and writes it only on a
  switch. A `base` passed in is ignored; there is no BASE switch any more.
- **One picture holds all four**: a mountain per block, as wide as its dates
  and taller for more volume A WEEK (so its area is the work); a hill per
  month outside a block, scaled apart and at most six tenths as tall; a tree
  per session, taller for more sets; blossom a record. No weight in the
  whole history: mountains measure sets a week. The header states all four
  totals. Timeline at 5px a day at least.
- **Trees stand on the skyline** at their date (`skyline`), every second and
  third a tenth and a fifth of the way down the face, so a tree always
  stands on whatever is highest there and no mountain can hide one. Placed
  in `layout`, drawn after the ground. Block names are cartouches on the
  ground under their mountain. No decoration on a slope may look like a
  tree: FUJI's stippled pines and DUSK's canopy rounds were taken off.
  DUSK's black pines carry an orange glow, or they vanish on violet.
- **PRINT**: `PRINT.fuji`, `.ink`, `.dusk`, each the same layer list (sky,
  far, hill, block, mist, ground, tree, after). A new print is one more
  object; nothing else changes.
- **A block ends the day before the next starts** (`Range.blocksOf`), as in
  TRAIN. 0.1.x ran an open block to today over every later one.
- **Tiles of 1024px**, painted when near the screen and emptied when far,
  everything placed in whole-picture coordinates and seeded from them, so
  tiles meet without a seam. One canvas for a 4-year history at 3x was past
  what an iPhone allows [ASSUMED from its limits, never watched failing].
- **Opens on the latest session**, not on today, so a log that stopped
  weeks ago does not open on bare field.
- `tools/range-lab.html` draws all prints on made-up history, touching no
  store. **Not watched on the iPhone.**
- **0.4.0, 2026-10-08** (Tom, from COACH: "No hills, 1 Block - 1 Mountain
  Make Records fruits on trees"): time outside a block is flat ground (the
  `hill` drawings stay, unused), a block's flanks are short so neighbours
  stand apart with a valley, and a record bears three fruit on its tree in
  every print. TRAIN's Profile changed with it. 0.3.2: a range built before
  it is on the page opens on the latest session once placed; `opts.perDay`
  lowers the 5px a day floor (COACH passes 2). 0.3.3: a resize rebuilds on
  the next frame, not inside the observer.
- **0.5.0, 2026-10-09** (Tom, from COACH: "Don't make the mountains wider
  to represent length"): every block is the same width, the busiest
  block's trees at `2 x perDay` apart, and a day stands where its date
  falls inside its own block. Time outside a block is as wide as its trees
  need, an empty stretch a 28px valley. Height still volume a week.
  Measured: 14, 45 and 62 day blocks all 452px at 1600, 240px at 390,
  every tree on its own block.
- **0.5.1, 2026-10-09**: 0.5.0 placed every day off the blocks-only list,
  so a history with no blocks drew all its trees at the left edge (Marc,
  81 sessions on one spot). And everyone has a **Block 1** (Tom: "Give
  everyone a default Block 1"): training before the first block, or all of
  it with none, is a mountain named Block 1. Drawn only (`auto: true` in
  `layout`), never a row; `Range.blocksOf` does not include it.

## A row whose id names another type (2026-11-16, `records.js`)

The PC's store held 769 COACH client rows as `local|cset|...` typed `set`
(and `cex` as `exercise`, `csession` as `session`, `cexcat` as `excat`), the
client's prefix gone from the key, `updated_at` 8 and 9 Oct. Every file up
to 14 Nov 23:46 was clean; every 16 Nov file had them. `Rec.all('set')`
counted 253 client sets as Tom's. They are the copies TRAIN's `?client=`
adapter hands out (`back()`, train/index.html), which keep the client's id.
They reached the PC whole while its store came up near empty (Local Storage
recreated 14 Nov 21:45, IndexedDB failing on the full disk), most likely
from live sync's copy, so no stored row stood against them. **Not proved:**
how such copies left a client TRAIN on 8 and 9 Oct; COACH frames it, and
cloud.js, the sheet and claude.js all stay out of frames.

- **`merge` refuses** a row whose id's type segment is not its `type`
  (`fits`); `Rec.misfits()` counts them. The 14 Nov file has none that
  differ by type (55 differ by key only, left alone).
- **`repairTypes`** runs wherever `repairDates` does (boot, the IndexedDB
  read, a kept-out type arriving, reload): the type from the id, the key from
  the id when the id carries a prefix the key lost, only when the result
  rebuilds the id exactly. Each is a write stamped now and announced, so live
  sync sends the right copy on. Checked on the real rows: 769 of 769 came
  back as the 14 Nov file has them.
- One `rec:` smoke check, watched failing on the old file.

## Ready is not whole (2026-11-16, `Rec.whole`, `cloud.js` 0.2.9)

Every backup that caught up with live sync from 06:56 on 16 Nov held 4,700
rows of 26,000: no sets, most dated rows absent, no extra tombstones. Runs
where live sync did not connect held everything. STATUS.exe, SPEAK.exe and
Main Menu.exe share `desktop/data` with Backup.exe, and with all of them
open IndexedDB answered the backup page later than IDBWAIT (2.5 s), so
`Rec.ready` and `Rec.need` went ahead on the trimmed fast half and the page
saved it ten quiet seconds after live sync connected. A run with no live
sync waited two minutes, long enough for IndexedDB. Proved: a copy of the
store opened alone gave 26,255 rows, the real one with the programs open
gave 4,984. Nothing was lost; the files were short.

- **`Rec.whole()`** resolves `{ok}` once IndexedDB has really answered for
  the big half and every kept-out type asked for so far, `{ok: false, why}`
  if it failed. It starts no load: call `Rec.need()` first.
- **`tools/backup.html`** waits on it, 150 s at most, and on a failure or a
  timeout saves nothing (Backup.exe logs FAILED, the last good file stays).
  A wait of 5 s or more is written on backup.log's inbox line.
- **`cloud.js` 0.2.9** waits on it too, a minute at most, before its first
  merge: a row heard from the cloud while the IndexedDB copy is still on its
  way met no copy and was taken whole, over a newer one.
- **Why IndexedDB was that slow: `todoist.js`.** Profiled over the
  programs' debug port: Main Menu's page at a full core and 5 GB, 77% of it
  inside `announce` from `TodoistSync` writing rows. Its `same()` compared
  whole payloads by `JSON.stringify`, and live sync hands a row back with its
  keys sorted and empty lists and nulls gone, so no Todoist row ever matched
  again. Since it moved into STATUS (05:34, 05b93b2) every pass in every
  STATUS rewrote all 461 Todoist rows, each write redrew every open app, and
  the rows went round live sync and the channel to the other STATUS, which
  did the same. `same` now compares content (`canon`: sorted keys, empties
  dropped). A busy page holds its IndexedDB transactions open, and nothing
  else on the store is answered. One `todoist:` and one `rec:` smoke check.

## One merge per answer (2026-11-17, `cloud.js` 0.2.12)

Tom: "why does motherbase take so long to open". The hosted home screen in
his Chrome froze for 116 s in one long frame inside Firebase's socket
handler (Long Animation Frame entries, read off the live tab): 1,023 rows
had arrived since that browser last opened, `onRow` merged each one alone,
so each announced and the home screen redrew once per row, about 113 ms
each. That frame is also why the device row read first paint 39.9 s. `onRow`
now gathers rows and `flushRows` merges them as one `Rec.merge` when the
SDK's loop ends (a 0 ms timer), and before the value event, a push or an
unlisten acts. One `live sync:` smoke check (40 rows, one merge).

**0.2.16 (2026-12-18):** 0.2.12's buffer was named `inbox`, a top-level `var` that overwrote `function inbox()`, the client's tray reader, so no program reached a client's TRAIN since 0.2.12 (dated 2026-11-17). It is `rowsIn` now. **Never reuse a top-level name in cloud.js**; four `tray:` smoke checks catch this one.

## Live sync boundaries (2026-09-24, `cloud.js` 0.1.3)

A row stamped more than a day ahead (`soon()`) is never sent and never moves
`pushed` or `seen`; a stored boundary past it resets on read. A push carries
its edge from chunk to chunk. In a frame, `Cloud.state()` and `Cloud.sync()`
ask the top document, and the top starts when a frame signs in. Known cost:
the two leftover 2999 tombstones keep `Rec.newerThan` true, so every push
runs `Rec.export()`. Root Known traps has why.

## A row saved nowhere is not received (2026-09-30, `cloud.js` 0.2.1)

Tom's Chrome: localStorage full at 5.15M chars, every IndexedDB open on the
origin answering "Internal error" (its database was recreated empty on
2026-09-28), so arriving rows lived in memory only while `seen` moved past
them. Signed in, Live, and two weeks missing. `Rec.unkept()` and
`Rec.onUnkept(fn)` now count a row that reached neither half; the top
document's cloud.js then holds `seen` still, sets it back to the start, and
the row says to restart the browser. Two `rec:` smoke checks. A device that
lost rows EARLIER is healed by 0.2.2's daily check, below.

## A push never replaces a newer row (2026-09-30, `cloud.js` 0.2.2)

All 15,801 rows in Tom's Chrome matched the cloud's times after two weeks of
use elsewhere: a first push (`pushed` empty) sent every row, before the cloud
had answered, and a write replaces. Unproven that it happened; it cannot now.

- **Nothing goes up until `loaded`** (the listen's first `value`, which comes
  after every child event) **and `conn`**. A device with nothing pushed reads
  the whole cloud first. After a dropped connection it listens afresh.
- **`plan(rows, since, base, cloudAt)`** skips a row the cloud holds at the
  same time or newer (`had`); the boundary still passes it.
- **`redo`**: hearing the cloud hold an OLDER copy (`child_changed`) or a row
  leave the window from below (`child_removed`) sends ours again. That covers
  two devices racing on one row, and devices still on an older cloud.js.
- **The window starts `LOOK`, two days, before `seen`**: a row is stamped
  when written, so a phone's late push is older than a PC's `seen`.
- **The daily check** (`check`, 20h apart, and on Sync now): a shallow read of
  the cloud's ids against every id here. Lacking here: fetched, tombstones
  too; over 300 with a live one among them resets `seen`. Lacking there:
  `redo`. Ticks past the home screen's 800-day purge and `smoke*` types are
  left alone. The row says "Brought back N rows".
- **No database rule.** A refused row fails its whole 400-row write and would
  stall the boundary; string comparison in the rules was never watched.
- **Known cost:** Rewind (restore, replace) on a signed-in device gets back
  any row the cloud has that the backup lacks, within a day.
- **Fifteen `live sync:` checks** drive start, push, repair and the check
  through `Cloud._probe`, which now takes `store`, `keys`, `pushed`, `seen`
  and `checked` too, writes no setting, and puts everything back on
  `_probe(null)`. Each was watched failing. Not watched on a real database.

## A row merged with an old stamp goes up (2026-12-29, `cloud.js` 0.2.20)

`push` sends rows stamped after `pushed`. COACH merges a client's send with
the client's own stamps, so Zef's first send (191 sets, 22 Nov to 22 Dec,
taken on the PC 28 Dec) stayed on the PC: other devices got his card and
none of his training. Same for a client file or a restore.

- `Rec.on` now goes to `changed`: an announced row stamped at or before
  `pushed` that `cloudAt` does not hold at that time goes on `redo`. Rows the
  database handed down are in `cloudAt` before their announce lands (it is
  gated), so they are not sent back. Two `old stamp:` smoke checks.
- `tools/backup.html` runs `Cloud._check(true)` once live sync has caught
  up, every run, and waits for its push (`_look().pushing`), so anything the
  cloud lacks from the PC store is up by morning, whatever code wrote it.

## A row sent late reaches every device (2026-12-25, `cloud.js` 0.2.19)

The desktop programs held 199 rows older than the cloud's, 14 deleted ticks
still live among them. 190 were written in one minute on 11 Dec, just after
the iPad's last recorded open; it was signed out until 21 Dec. The window is
by when a row was WRITTEN, and the daily check compares ids, not times, so
nobody was told. Reproduced on Google's emulator with the old file: 0 of 204.

- **Notes:** a write holding rows stamped over `LATE` (a day) ago also writes
  `u/<uid>/late/<ms sent>-<random>` = `{<escaped id>: updated_at}`. A write
  unanswered over an hour (a phone asleep mid-send) gets its note on landing.
  `hearLate` reads the notes from two days before `cfg.late`, before `loaded`,
  and fetches only rows held older or not at all; over 300, it sweeps from
  the oldest. An empty account writes none. No rules change: it sits in `u/$uid`.
- **The sweep:** every row below the window, 1,000 at a time with a pause,
  once per device per 30 days, resumed from `cfg.sweepAt`. It covers what was
  missed before, and devices still sending on older code. Rows at the same
  time are never merged: the cloud's copy has lost its empty lists.
- **`swept`** on the `device` row says when each device last finished one.
- **Any new writer to `u/<uid>/rows`** must leave the note too (`NATIVE.md`).

## One bad row never stops a device (2026-10-05, `cloud.js` 0.2.5)

The 2026-10-05 nightly backup: the iPhone STATUS app's push threw "values
argument contains undefined" on one meal row for days, and no TRAIN set
reached the cloud after 12 Sep except one day. Firebase checks a write
before sending and THROWS on `undefined`, NaN or a key holding `. # $ / [ ]`;
one such row failed its whole 400-row chunk, `pushed` stayed put, and every
later push threw on the same row. IndexedDB keeps `undefined`, so it never
healed. Now `plan` sends the row as JSON reads it, and `write` retries a
thrown chunk one row at a time, leaving out (and counting in `refused`,
`refusedIds`) a row that still throws; the boundary passes it like a photo.
A refusal that comes back later (rules, network) still fails the push.
Three `live sync:` checks with a stand-in that throws the way Firebase does.

## What the LIVE SYNC row may claim (2026-09-24, `cloud.js` 0.1.4)

Tom: "overall the diagnostic feedback has been innacurate." Both desktop
programs sat signed out by Google for seven hours under a row saying Live.
Now `state().conn` (Firebase's `.info/connected`) is the only thing that
earns "Live as", a cancelled listener clears `live`, a lasting
`onAuthStateChanged` notices a sign-out mid-session (`out`, `lost`), and
"last synced" is `sentAt`/`gotAt`, moved only by a write that landed or a row
that arrived. `Cloud.sync()` resolves with the row count and rejects with the
reason. Untested: a sign-out while the page is open (needs a real account).
Why Google dropped the desktop sign-in is still unknown.

## A full fast half (2026-09-24, `records.js`)

Main Menu.exe could not sign in to Google: "web storage must be enabled".
Its localStorage held 17,672 rows, 5.8M chars, 4M of them TRAIN sets, and
no key could be written. Firebase tests a write before it opens a sign-in.
Once IndexedDB answers, `trimFast` now brings the fast half back to 3M chars
once it is past 3.5M: oldest-dated rows first, never undated rows or
settings, and only rows IndexedDB holds at the same or a newer time. One
`rec:` smoke check covers it. **IndexedDB was NOT "written always"**: on
that PC it held 65 rows against 17,655 in localStorage, because rows from
before it existed never went in. `makeRoom` copies every missing row in and
waits for the transaction to complete before anything is trimmed.

## Faster open (2026-09-30, the plan Tom picked on 24 Sep)

The Galaxy A10 is slow on every open. Measured on a store the size of his
(12,561 sets, 16,302 rows, 4.6M characters) in headless Chromium slowed 6x:
the home screen went from first paint 1.94 s and Rec.ready 3.33 s to 1.43 s
and 2.05 s once TRAIN had opened once; TRAIN's first paint 0.87 s to 0.47 s.

- **Every open is timed** (`Rec.timing()`): `paint` (the browser's first
  contentful paint), `fast`, `boot`, `ready`, `lazy`. DATA says "Opened in X s
  here" and each device's row carries `open.<app>`, so the A10's figure can
  be read on the PC.
- **report.js and cloud.js arrive after Rec.ready** (`io.js`, `afterOpen`),
  never while the first screen draws. DATA opened sooner fetches cloud.js at
  once (`IO.loadCloud`). `import.js` is fetched by the home screen only when
  a spreadsheet is brought in. The home screen asks for one app's file (a
  HEAD) when that app's frame is first made, not all fifteen on every open.
- **ROOM's sync frame signs in from OUTER HEAVEN** (cloud.js 0.2.14, 2026-11-30, Tom: "It should not be a separate process"): the `?sync=1` frame (LEAD, never top) takes `{mbHandoff: user}` from its parent at http://127.0.0.1:8777 or localhost:8777, for this Firebase project only, never over a signed-in frame or another account, through the second copy (`mb.signin`). `boot()` now asks for LEAD, not the top document: until then the wallpaper's sync frame never connected on its own.
- **SPEAK's recordings are kept out too, device only** (2026-11-30): `tclip`
  and `smodel` are LAZY 2 in `records.js`. They were 45 of the PC store's
  58 MB and every app parsed them on every open (123 MB a desktop program;
  STATUS's Rec.ready 2.07 s, now 1.37 s, at 4x CPU slowdown on his backup).
  Read only by name (SPEAK declares them) or by a whole `Rec.need()`; a sweep
  with no types (export, newerThan, types, stats) leaves them out, and
  `cloud.js` 0.2.13 and `claude.js` wait on `Rec.need(Rec.lazySync)`.
- **A page can name the types its open reads** (2026-12-29, `records.js`, A
  PAGE'S OWN LIST): `window.MB_READS = [...]` before `records.js` loads.
  Every other type is then read by name when asked for, or all of them, one
  type at a time, by `Rec.need()`, `Rec.need(Rec.lazySync)` or an export; the
  fast half keeps its copies, since the owning app paints from them.
  `MB_LATER` are types shown a moment later, which never hold up Rec.ready.
  `Rec.strays()` lists types read and not named, and `_review.html` fails on
  one. STATUS and COACH have a list; a page without one is unchanged.
- **`window.MB_FIRST`, beside it, names what the first screen is made of**
  (2026-12-29, COACH, `records.js`, WHAT A PAGE SHOWS FIRST). `0`: the whole
  type, put back in the fast half when a full localStorage lost it (`write`
  drops the fast copy then, and nothing used to restore it). A number: that
  many days, read and announced before the big read. `Rec.answered` is false
  until IndexedDB really answers; ask it, not `Rec.hydrated`, before a screen
  says "none". Two `first:` smoke checks.
  On such a page anything that must see a type it did not name waits on
  `Rec.need(type)` first, as for sets. `Rec.drawn()` marks an app's first
  usable screen; `report.js` keeps the last ten in `open.<app>.log`:
  day, version, screen up, rows in, code arrived, first paint, and `reload`
  when it was one. Code late means the network or sw.js, not the store.
  Seven `list:` smoke checks.
- **A window on a kept-out type** (2026-12-31, TRAIN, `records.js`, A WINDOW ON
  A KEPT-OUT TYPE). Tom: "Train just took 10 seconds to open on my phone". His
  iPhone painted at 0.2 s and was ready at 10.1 s: it read 13,700 sets and
  18,000 rows of other apps first. A number of days in `MB_FIRST` for `set`
  keeps those days in the fast half and makes Rec.ready wait for them only.
  The rest is read behind the screen in 500-row pages.
  - `Rec.windowOf(type)`: the window's first day while older rows are still
    coming, '' once all are in. Until then never show or write anything worked
    out from the whole type.
  - `Rec.landed(type)`: true once IndexedDB really handed over all of it,
    false when it could not. Rec.need gives up after 2.5 silent seconds.
  - A patch or delete of a row not read yet waits until it is, past those
    2.5 s too. Before, such a patch wrote a row of only the changed field over
    the stored one.
  - Five `window:` smoke checks; `_review.html` fails if TRAIN's ready waits
    for the whole log.
- **Sets are kept out of the open** (`records.js`, KEPT OUT; the root brief's
  data model has the rules). Rec.ready waits for a kept-out type only when
  something touched it before ready. `cloud.js` 0.2.3 starts nothing until
  `Rec.need()`; `io.js` backup, restore and the sheet sync call `needRows()`.
  Nine `rec:` smoke checks drive it in fresh frames: nothing read at boot,
  a first read starts the load, need brings all, the fast-half copy goes, a
  held patch keeps fields it never saw, an older merged copy loses, a held
  delete happens, and a boot-time read has sets by ready.

## No re-read on every write (2026-10-02)

Tom: "Opening the apps takes too long." Measured on a store his size (12,561
sets, 18,300 rows) in headless Chromium at 6x CPU. The big one: every local
write poked the parent and every frame, and each ran `Rec.reload()`, a full
re-read of both halves and of every set it held. The home screen's kernel
(`wrote`, in `index.html` and `block/index.html`) poked a second time.
One tick in STATUS with five apps open in home: 2.2 to 4.2 s of blocked main
thread before, 0.12 to 0.25 s after. BLOCK opened from home settled in 3.3 s
before (it writes on every redraw), 1.3 s after.

- **`channelOk()`**: on http(s) with BroadcastChannel, a write that carries
  rows does not poke; the channel already delivered them. A row-less
  announcement (`clear`, `repairDates`) still pokes, since only a re-read
  shows a wipe. `file://` pokes as before. `Rec.channel` exposes it; the
  kernel's `wrote` pokes only when it is false. The receiving side is
  unchanged, so an older cached sender still works.
- **`wins()`** answers "the same write, read back" from the `serial`
  snapshot with one `JSON.stringify` before falling back to `canon`. Every
  open meets each row twice; canon cost about 200 ms of each open at 6x.
- **`Day.label` / `Day.short`** keep one `Intl.DateTimeFormat` per option
  set. `toLocaleDateString` built a new one per call: 500 ms of LOG's open.
  A time-only ask gets the date added, exactly as `toLocaleDateString` does.
- **`sound.js`** builds the audio context and its reverb on idle after a
  fresh open, not on `pageshow`; a page back from the bfcache wakes at once.
- Measured and ruled out: no signal and a 2 s, 50 kbps line open as fast as
  full signal (`sw.js` answers from the phone first); V8 compiles the shared
  files off the main thread, so code caching is not worth chasing; a cached
  `Intl.Collator` sorts no faster than `localeCompare` in `Rec.all`.
- Three smoke checks. The poke one was watched failing on the old file.

## The fast half lets go of the copy there now (2027-01-02, `records.js`)

A deleted set came back in Safari's engine in some runs of the review. Recorded
on the PC: a page began loading the sets, read one from the fast half, and the set was
deleted while IndexedDB was still answering. `moveOut` then threw out the fast
half's copy because IndexedDB held the one it had READ; the copy there by then
was the delete. For 125 ms the delete was in neither half, and a page opened
then, or an app closed then, had the old set. An edit could go the same way.
`moveOut` now reads the copy again before it goes, as `trimFast` and `spare`
always have. **Anything that clears a fast-half row checks the stamp of what is
there at that moment.** Smoke: "rec: a set deleted while the log is still loading".

## News from another page is already old (2027-01-02, `records.js`)

A page writes a row to the fast half itself, then tells the others, who hear it
a moment later. One page edited a set, a second deleted it, and a third, hearing
the edit last, wrote it back over the delete until the next message came; a page
opened in between read the deleted set as alive. `caughtUp` checks a row heard
from a neighbour (`bc` or `storage`) against the stored copy and takes the newer,
or both where they join a field at a time. Only heard rows pay for the look.
**Never write a heard row to the fast half without that check.** Two smoke checks,
"rec: an edit heard after the set was deleted" and "rec: two pages' edits".

## Pictures: frames, word colours and fonts (2026-10-02, `io.js`)

From a TRAIN session, Tom's "beautiful export option for train", a frame for
IG stories with nothing in the middle. Additive; no caller changed.

- **`IO.share({frame})`**: an app that hands in `frame(o)` gets LAYOUT Frame
  or Card on the panel (`shareLayout`, Frame first). `o.style` is the style
  id. Size is hidden for a frame. The node is never given `.mb-glass`; a
  frame tints its own panels.
- **`IO.frameShot(node, {edges})`**: lays the node out at `frameSize()`
  (390 by 693.3) and pictures it as the whole 1080 x 1920 story. It hands the
  node `IO.STORY.frame`'s insets (180 top, 220 bottom, 72 sides: what a
  posted story covers, tighter than a card's `safe`, Tom: "You're not
  maximizing the full verticality") as `--story-t`, `--story-b`, `--story-x`, so
  the app's CSS stays free of raw sizes. `edges` darkens the top, bottom and
  right edges and never the middle (`IO.shot`'s `edges`). `IO.share` no
  longer asks for it: TRAIN's frame draws its own fades in the theme's
  colours, because black edges sat under a light theme's dark words.
- **Every word in every picture came out in the body's text colour**, the
  card's green gains and gold block line included. The wrapper copied the
  body's computed styles, and `-webkit-text-fill-color` (with the other three
  "the text colour" properties) comes back written out and is inherited. They
  are no longer copied. Pictures from STATUS and TRAIN change colour.
- **Fonts go into the picture** (`IO._faces`): an SVG drawn as an image can
  fetch nothing, so every picture was in the device's plain font. The
  `@font-face` rules for the families the node uses are written in with their
  files as data. The suite's own fonts come from the phone's copy, offline
  too. A Google font (Block's IBM Plex Sans) needs signal and falls back as
  before without it; this sandbox has none, so that half is unwatched.
  Capped at `FACE_WAIT`, 2.5 s.
- Three smoke checks: a word keeps its colour (watched failing on the old
  file, 0 accent pixels to 630), a frame is the whole story with the middle
  empty and nothing under the reply box, and the panel offers Frame only to
  an app that gives one.

## The demo's storage switch (2026-09-30)

At the top of `skins.js`, so it runs before any file reads storage. With the
tab's `mb.demo` flag set: `window.localStorage` is replaced (a Proxy: every
key, rows too, in the TAB's sessionStorage under `mbdemo:`), the store's
own database `motherbase` refuses to open so `records.js` runs on the fast
half alone, every other `indexedDB.open` and `deleteDatabase` is prefixed
`mbdemo:`, `BroadcastChannel` names are prefixed, and a `storage` listener
hears only `mbdemo:` keys, translated back. `g.MB_DEMO` is set; `io.js`
reads it (`DEMO`). Leaving sets `mb.demo.wipe` in the real storage, and the
next load, holding nothing open, deletes every `mbdemo:` key and database;
any load outside the demo clears the tab's `mbdemo:` keys.

**Why the tab and not IndexedDB** (the same day): the first version kept
rows in page memory and waited for IndexedDB before reloading onto them.
In WebKit that save took 6 seconds on one run and never finished on
another, so the iPhone sat on "Filling in a made-up person"; in a Chrome
whose IndexedDB errors or whose localStorage is full the rows never
survived the reload and it filled and reloaded forever. sessionStorage has
5.2M characters of its own in both engines (measured), the demo is 1.7M,
the tab's frames share it, and it goes with the tab. `demo.js` fills at
most once per tab per day (`mb.demo.tried`); a page back unfilled says so
and stays. A row over 64KB, a photo, lasts until reload in the demo.
Watched in WebKit and Chromium, clean, with IndexedDB erroring and with
localStorage full: filled in 0.4 to 2 s, TRAIN shows all 1,041 sets, LEAVE
DEMO pressed leaves no `mbdemo:` key. Four `demo:` smoke checks; the
fourth opens a second demo page and must find the first page's row at
once with no IndexedDB behind it, and was watched failing on the old file.

## Why the sign-in goes (2026-10-01, `cloud.js` 0.2.4, `report.js`)

Tom: "Why am I getting logged out so much?" The Google sign-in lives in the
site's own storage beside the rows, so anything that empties one empties the
other. Evidence: two "PC, Chrome" device rows in the 2026-10-01 nightly
backup, so Chrome's storage for the site was emptied at least once (the
device id lives in localStorage). Two causes, still not told apart:

- **The browser clears it.** Nothing ever called `navigator.storage.persist()`,
  so Chrome and Safari treated the site's storage as theirs to evict.
  `report.js` now asks once per open from the top page (not Firefox, which
  prompts), and writes `disk: 'kept'` or `'can be cleared'` on the device row.
  The Browser pane answered "can be cleared": Chrome grants it to an
  installed app or a site with engagement, not on request alone.
- **No lasting storage answered.** With IndexedDB erroring and localStorage
  full (Tom's Chrome, 2026-09-30), Firebase keeps the sign-in in
  sessionStorage, which ends with the tab. `Cloud.state()` now hands out
  `kept`, `lostKept` and `authErr`, and the device row carries them as
  `auth`. `SESSION` in `kept` is this cause.

Read every device's `disk` and `auth` in the nightly backup before guessing.

**2026-11-16, asked again.** The 14 Nov backup: every device `disk: kept`,
`kept: LOCAL`, no `authErr` anywhere, so Google never refused a token. Only
"PC, desktop program" carries `lostKept: LOCAL`. Two PC causes found, both
outside the code: C: (222 GB) hit 0 MB free on 15 and 16 Nov (`backup.log`
SKIPPED), and Windows logged 10 power losses since 1 Oct (Kernel-Power 41,
bugcheck 0; Tom: him or Meralco, plus a cheap PSU). Either can stop
WebView2 reading or keeping its store at start. Unproven which; 30 GB was
freed that day. No code change.

**2026-11-16, 8am, "I get logged out???"** Not a sign-out. The program had
reopened at 07:58:28; its own `mb.cloud` showed `lost` empty and a send at
07:59:19. For the ~45 s of start (auth, then `R.need()`) DATA read "Not
syncing yet. Starting up." over a Sign in button. io.js 0.1.18 says
"Signed in as X. Connecting" with no button until start ends or `why` is set.
Also seen: Local Storage was recreated "since it was missing" on 14 Nov
21:45 (Chromium's LOG) with no power loss or restart logged near it, and
another power loss at 04:41 on the 16th. Same morning the store's IndexedDB
answered slower than live sync waits with three programs open on it
(`tools/backup.html`, Rec.whole); Firebase keeps the sign-in there first.
cloud.js 0.2.10 keeps a second copy of the sign-in (`mb.signin`), tested with
a made-up copy only: Google refused it and the copy deleted itself.

**Open, asked by Tom the same day: "keep TRAIN to caring about the last
month".** 13,168 of 25,854 rows are sets, 231 from the last month. Apps open
in 1 to 4 s on the desktop (device rows); the slow part is live sync's start,
which waits for every set (`R.need()`) and IndexedDB (`R.whole()`). Not
measured which step costs the time: cloud.js 0.2.11 writes `took` on
`mb.cloud` (ms since open for sdk, auth, need, whole, first, sent); read it
from `desktop/data/EBWebView/Default/Local Storage/leveldb` once a desktop
program has started twice on 0.2.11. If `need` is the cost, the plan is
live sync starting on recent sets and reading an older set only when the
cloud sends one or a push needs one, never cutting what TRAIN keeps
(records, Profile, range.js and COACH read all of it). That touches
records.js; another session was editing it that day. Also seen: the hosted
home in Tom's Chrome froze for minutes at 1.4 GB with 1,619 rows in its
store and its set read taking 24 s.

## The start screen (2026-10-04, `boot.js`)

Tom: "a sort of cool startup animation when we're opening up the app",
"game start load screen initializing system vibes", and the rule over all
of it: "it should only hide the load time, never cause delay". The home
screen and the phone apps (the roster's `phone` flag) only.

- **Opt in with one tag, in the head, straight after `skins.js`.** Later and
  it shows after the page it is meant to hide. A smoke check reads every
  opted-in page's head for it; a new phone app adds the tag and its folder
  to that check's list.
- **When:** the first page a tab or installed app opens, top document only;
  sessionStorage `mb.boot` remembers. A reload, a frame, or an app opened
  from the home screen gets nothing. `?boot=1` forces it (in a frame too,
  which is how the smoke opens it); `?boot=0` never.
- **How long:** four stages, each lit when true, never on a timer: PAGE
  (parsed), THEME (`Skins.current`), STORE (`Rec.hydrated`; the home screen
  draws nothing before it), DRAWN (one frame after the three). Hooked on
  `DOMContentLoaded` and `Rec.ready`, a 40ms timer as the floor. Measured at
  6x CPU on all nine pages: the screen leaves 20 to 40ms after the last
  stage, which is the frame the page paints in anyway. A page whose
  `Rec.ready` work blocks the thread (STATUS, about 550ms at 6x) holds it
  for that long because nothing could paint sooner. Four seconds is the cap,
  and then it says which stage it was waiting on. A tap or a key ends it;
  the exit runs with pointer events off, so the app takes a tap at once.
- **Every line is a fact:** the build is `mb-version`, the store line is
  `Rec.timing().ready`. No fake progress.
- **Before a theme lands there are no tokens.** Every `var()` carries the
  scale's own value and a system colour (`Canvas`, `GrayText`), never a hex;
  the accent falls back to grey, so the window lights up in the theme's
  colour the moment the THEME line prints.
- **Every class is `mbb-`.** It sits over app CSS, and TRAIN's own `.seg`
  and `.n` restyled the bar when it used short names.
- **A quote inside the CSS string breaks the file.** The CSS is single-quoted
  JS; a font name goes in double quotes. One edit broke it and the smoke's
  "clears itself" check caught it.
- **Never in the way, whatever breaks** (the same day, before it went to
  clients). Until then, a throw between the screen going on and its timer
  starting left it over the app for good, and the cap could not help: the
  cap lives in that timer. Now `kill()` is armed first, a hard stop at the
  cap plus 1.5 s calls it whatever else happens, and a catch around the
  rest, `poll` and the exit calls it on any throw (`Boot.why` `'error'`,
  `Boot.err` the message). `?boot=fail` and `?boot=hang` drive both in two
  smoke checks, which were watched failing with the net taken out.
- Watched in Chromium only. Not run in WebKit (no WebKit build in the cloud
  session it was made in) and not on the iPhone.

## Theme fonts kept here (2026-10-05, A5)

Every family a factory theme or STYLE's picker names is in `shared/fonts`: latin
woff2 files, one stylesheet per family (`<slug>.css`) and its licence beside it
(`<slug>-LICENSE.txt`, all OFL; Arimo moved from Apache to OFL upstream).
`tools/fetch-fonts.py` fetches them; add a family to its list AND to
`LOCAL_FONTS` in `skins.js`. `Skins.font()` links only the current theme's
stylesheets, from this copy, and Google only on that link's `onerror`;
`sw.js` keeps them like any file, so a theme opened once works with no signal
(watched in headless Chromium: a VT323 theme reopened offline was VT323).
One smoke check fetches every family's stylesheet and every file it names.

## The sync dot (2026-10-06, `io.js`)

`IO.syncDot()` puts a dot after the header's `.logo` (or ARC's `#logo`, FORM's
`.brand`) once cloud.js is in: green while `state().conn`, amber or red plus
the words "Not syncing" otherwise, a tap opens `IO.cloudRow` in a dialog.
Hidden when the device never signed in or signed out on purpose (`!on`), from
a folder, in the demo, and in any frame, so HOME shows one and its framed app
none. A bad state shows only after 10 s, which covers every open's connect.
Phone headers stack the two words (under 480px), measured with no overflow
at 390 in TRAIN, STATUS, KITCHEN, SPEAK, CHECK IN, BULLET.

## Signed out, said loudly (2026-12-20, `io.js`, cloud.js 0.2.17)

The iPad's COACH sat signed out by Google from 11 to 20 Dec behind the dot's
two small words, and every set logged there stayed on the iPad. Tom: "lessen
the need to sign in". `IO.signedOutBar()` (after cloud.js loads, every app,
top document, not the demo or a folder) puts a fixed bar across the top while
`state().out`: what it means, LATER (this open only) and SIGN IN, which calls
`Cloud.signIn` there and then. Hidden for 4 s after open so a start that puts
the second copy back never flashes it. A device that never signed in or
signed out on purpose never sees it.

Why the sign-in went is still unknown, and signing back in used to wipe the
note that said (`lost`). Since 0.2.17 `backIn()` moves `lost`, `lostKept` and
`authErr` into `cfg.outs` (the last five, each with `back`, when it was signed
in again); `state().outs` carries them and report.js puts them on the device
row's `auth.outs`, so every sign-out reaches the nightly backup. Read those
before changing how a sign-in is kept. One smoke check.

## A tag at the point, always (2026-10-07, `chart.js`)

Tom, 2026-10-06: a pointed-at point shows its data AT the point. `c.scrub`
draws its tag whether or not the caller passes `onMove`; `onMove` still lets
the caller update its header. The tag says `o.fmt(p)`, else the point's own
title (its third item), else its value and, on a time axis, its date. A time
axis drops any date that would come within 6px of the one before it; the far
end outranks the regular date before it. Two smoke checks. WEALTH's two
charts on a numbered axis show a bare number in the tag (no peso sign): give
them an `o.fmt` in a WEALTH session. Not seen on the iPhone.

## The demo, filled for the widgets (2026-10-07, `demo.js` 1.0.1, seed '2')

The demo seeds what the home widgets read: `activity` names for BLOCK's ticks,
`pr` on sets by a copy of `TRAIN.recomputePRs`, WEALTH bill todos, ELEMENT's
`mix.plan`, `screen`/`deskon` rows, SPEAK `take` rows and a birth year. Each
shape was checked against the app that writes it. Gap found in passing: real
BLOCK never names a rhythm, so a rhythm streak shows its slug in STREAKS.

## GO: a todo or block opens the thing it is about (2026-10-26, `ui.js`)

Tom, pointing at a TODAY row "STATUS Check-In": make it open the actual
thing, and "I want an underlying system so I can do the same for other
to-dos."

- **`link`** on a `note` (any kind) or a BLOCK block: a web address, or a
  suite address `mb:<app>` / `mb:<app>/<spot>`. BLOCK's old web `link` is the
  same field; its plan carries it to TODAY and QUESTS.
- **A spot is the `show` message** the home screen's widget titles already
  send. `UI.SPOTS` lists each app and the spots it answers (STATUS gained
  `check`, the status check itself). An app that does not know a spot opens.
- **`UI.go(link)`**: on the home screen, `window.mbHome` (its `goTo`); in a
  frame of it, a `{lifeos:1, nav, show}` message to the top; on its own page,
  the address `<app>/index.html?show=<spot>`. The bottom of `ui.js` turns a
  `?show=` into the same message after load and takes it off the address, so
  no app had to learn it.
- **`UI.linkHTML(link, words, cls)`** draws `a[data-go]`; one capture-phase
  click listener in `ui.js` opens it before the row hears the press, so the
  words open and the rest of the row still ticks or edits.
  `Journal.textHTML` draws a line's words this way.
- **`UI.pickLink(cur, {what})`**: every app and its spots, a web address,
  Remove. Resolves the link, `''` removed, `null` unchanged. Apps a copy does
  not have are dropped when their folder fails a HEAD. `Journal.menuItems`
  carries "Link it" / "Change the link" for todos, so STATUS, LOG and QUESTS
  got it unedited; BLOCK's "Make the title a link" opens it.
- Five `go:` smoke checks. Watched in Chrome: QUESTS menu, Link it, Status
  check, click the words, STATUS opened with the check up; the same from the
  home screen's TODAY card; BLOCK's menu publishing the link into the plan.

## The mini calendar (2026-12-30, `ui.js`)

Tom: "This seems like a basic UI element". It is a shared part like a menu or
a switch; never call it one app's.
**Every `<input type="date">` gets it from one listener in `ui.js`**, so an app
writes a plain date box and never a calendar of its own for it. A press opens
it, typing still works, a pick fires `input` then `change`. On a touch screen
the phone's own picker opens. `UI.day(input, {span, pick})` shades days or runs
something after a pick; `UI.openDay(input, anchor)` opens it from another
control (BLOCK's date label). Clear shows unless the box is `required`. It is
a shadow root because apps' own `button` rules reached into it, and what the
host needs is `!important` because an app's `*{padding:0}` beats `:host`.
One `ui:` smoke check.

## Keeping his place (2026-12-30, `mobile.js`)

Tom: "minimize for a few minutes and we're already losing place and getting
wonky when we reopen". iOS throws a minimized page away, so coming back is a
fresh open and anything held only in memory is gone.

- **Every phone app hands its screen to `Mobile.keepPlace`** (`id`, `get`,
  `put`, `sheets`, `scroll`), runs before its first draw, and calls `settle()`
  in `Rec.ready`. The comment above it in the file has the whole contract.
- **A new sheet that takes typing** is wrapped in `Mobile.placed(name, fn)` and
  named in `sheets`. Its arguments must be plain JSON. `chips: 1` only where a
  press on a chip chooses; where it saves, coming back would save it again.
- **A box on the page itself** gets `data-draft="name"`.
- Kept two hours, the same day, this device only, never a row, never in a frame.
- **Never write a place with `localStorage` alone.** A phone's can be full and
  refuse in silence; `placeSet` asks `Rec.spare` for room, then uses the tab's.
- The reload that picks up a new version (`catchUp`) waits while a sheet is up
  or a line is half typed.
- Prove it with `tools/place-check.py` (WebKit on the PC, `--engine chromium`
  in the cloud). It cannot show the real keyboard or iOS dropping the page.

## Ctrl+Z (2026-11-02, `ui.js`)

Tom: "add a ctrl z feature", "everywhere". Every `UI.undo` is kept (30,
newest last) and Ctrl+Z / Cmd+Z presses them one at a time after the
snackbar has gone; "Undone: <its words>" when the undo itself says nothing.
An undo run from the key or its button adds none of its own (`undoing`), or
Ctrl+Z would flip a change back and forth. A text box keeps its own Ctrl+Z.
Every app and the OUTER HEAVEN board got it unedited. One smoke check; watched
in Chrome on the smoke page and on the board (a cleared ramble came back).

## History

`HISTORY.md`, beside this file, holds the debt list, the numbered foundation
findings other briefs cite as "foundation item N", and the app icon rework.
Read it when working in that corner; add build stories there, not here.

## Axis words never touch (2026-11-16, `chart.js`)

From a HOME session, Tom: "Do this task here". `c.grid` printed a side number at every step, so a chart about 60px tall printed 80, 81 and 82 over each other; it now keeps every second (third...) step, line and number, when the steps are closer than the label size plus 4px. `c.labels` dropped nothing; it now leaves off a word that would come within `LAB_GAP` of the one before, and a lit one (third item) outranks those before it, the way `timeAxis` already did. One `chart:` smoke check, watched failing on the old file (5 numbers in 60px). Found by `tools/home-sweep.py` (WEIGHT, SLEEP, the measure card, TRAIN volume at 2 by 2), which now reports none.

## Everything answers and moves (2026-12-29, `mobile.js`, `motion.js`)

- The press shrink is on every control `controlAt` finds, not only `.mb-press`,
  through CSS `scale`, so an app's own `transform` survives it. `data-still`
  opts out.
- `motion.js` works out the screen from `SCREENS` and the list from the press.
  An app whose tabs do not rise names its screen with `data-screen`.
- It wakes on a trusted pointer press only. A test sets `MB_MOTION_TEST`.
- Any new animation goes through `Motion.play`: its timer takes the animation
  off in a page that is not drawing, where it would hide the content for good.
- A comment inside `base()`'s stylesheet must hold no bare backtick: it ends
  the string and takes `Mobile` down in every app.

## A swiped row's button is a press (2026-12-28, `mobile.js`)

- `Mobile.swipe` read a finger on its own button as a new swipe and slid the
  row shut on lifting, before the click. With Reduce Motion on, the click hit
  the row every time and DELETE never ran; without it, a race. A touch that
  starts on the button is ignored now, a drag on an open row starts from where
  it stands, a tap on an open row shuts it, and `touchcancel` ends a swipe.
- It is touch only, so it is never the only way to delete: a mouse needs a
  visible control or a menu.

## One drag, always one ending (2026-11-16, `mobile.js`)

Tom picked B from the state-machine sweep, drags first: COACH's slot drag
listened on the window and heard a cancelled pointer; BLOCK, the home screen
and FORGE did not, so a release never heard left a block lifted out of its
lane, a ghost on the page, and the board refusing to redraw.

- **`Mobile.drag(ev, {start, move, drop, tap, cancel, slop})`** from a
  pointerdown. One named step, `d.state`: pressed, dragging, then dropped,
  tapped or cancelled. Exactly one of drop, tap or cancel runs, once.
  Cancel covers pointercancel, window blur, the page going hidden, Escape,
  a mouse move with no button down (a release never heard), a callback that
  threw, a new drag, and `Mobile.drag.cancel()`; `d.why` says which.
- **`Mobile.dragging()`** is the live drag's step or ''. BLOCK's
  `boardBusy` asks it. **`Mobile.drag.log`** keeps the last 20 endings.
- **Moved onto it:** BLOCK 1.0.27 (block drag puts the block back on any
  cancel; resize keeps its length), HOME 1.0.125 (card move leaves no ghost;
  resize goes back to its size). **FORGE 1.0.5** uses the browser's own
  drag and drop, which this cannot own: its redraw now waits while `drag` is
  set, catches up on dragend, and a pointer move with no button down clears
  a drag whose ending was never heard. COACH keeps its own, which already
  listens on the window. TRAIN's `holdToMove` listens on its list, which a
  redraw replaces, and is not moved yet: a TRAIN session's job.
- One `mobile:` smoke check runs all nine endings. Watched in headless
  Chromium with a real mouse: BLOCK reorder, then lift and blur, Escape and
  pointercancel each put the block back with no ghost and the board free;
  HOME lift and blur moved nothing, a real move moved the card, a resize and
  Escape went back; FORGE took a row landing mid-drag after the drop. Review
  212/212 WebKit at 390, 197/197 Chromium at 1280, smoke 483/483. **Not
  watched:** a touch screen's own pointercancel, on a real device.

## A todo is never done and cancelled at once (2026-11-16, `journal.js`)

From the state-machine sweep. `cancel(on)` on a done todo now undoes the
tick the way unticking does (`doneOn`, `doneAt` go, `by` goes back); it
left them, so a cancelled todo still showed as done on that day. `tick` on
a cancelled todo sets `cancelled: 0`, and a repeat's done copy is never
cancelled. One `journal:` smoke check through a stand-in store.

## One connection from a frame under another site (2026-11-17, `cloud.js`)

ROOM's wallpaper (OUTER HEAVEN, http on this PC) frames the home screen one widget at a time (HOME 1.0.134), so no suite page there is the top document and none would connect. `LEAD` lets a frame connect when its address carries `?sync=1` AND its top is another site (reading `top.location` throws); the suite's own frames keep `top === self` as the rule. It replaces the three `g.top` checks (onUnkept, autoFlush, start). From a HOME/ROOM session at Tom's ask. Not watched signed in: the wallpaper's WebView2 sign-in is the test.
