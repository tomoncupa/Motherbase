# FORGE (CLAUDE.md)

**Muscles come from the suite's one rule** (1.0.6, 2026-11-16): `musShare`/`musOf` ask `shared/muscles.js` `Muscles.forLift` with TRAIN's exercise row (`mus`), this app's `ftag`, the master list, then the group, exactly as TRAIN does. The week's per-muscle chips count DIRECT sets (each set once, toward the main muscle), as TRAIN's first view. Every master muscle is offered in the pickers. (CLAUDE.md) Since 1.0.7 (2026-11-17) the muscle picker offers the master list's groups (no Adductors), an old forearm name in a tag or slot reads as Forearm Flex. or Ext., and a muscle slot fits a lift whose main muscle or filed group is that muscle (`fitsSlot` asks `Muscles.forLift`).

Governs `forge/` only. The repo-root `CLAUDE.md` and `DOCTRINE.md` still apply
and win any disagreement. COACH, TRAIN and FORGE are one system: read
`coach/CLAUDE.md` and `train/CLAUDE.md` before changing what goes between them.

## What it is (1.0.0, 2026-09-24)

Tom: *"A program builder - that functions like block - that outputs programs
I can send to clients. Have it mesh with COACH and TRAIN. Make it up to our
par."* Tom only, desktop only, never in the client build (`DROP_APPS` in
`tools/build-client.py`; the folder is not in `COPY_DIRS`).

Settled with Tom before building:

- **Its own app**, not a tab in COACH: a BLOCK-style board needs the window.
- **Weeks × days.** A program is N weeks; every week has the same days.
- **Each exercise carries sets, a rep range, first-set load, RIR and rest.**
  No tempo, no %1RM. Add them only when asked. Supersets came 2026-12-30.
- **TRAIN still gets first sets only**, and from FORGE only set one's LOAD.
  The set count, rep range, bands, RIR, rest and note travel as a target
  TRAIN shows and never logs.

## The Algrowrithm is why (1.0.1, 2026-09-24)

Tom: *"Look up our algrowrithm file, thats why I wont prescribe numbers for
sets 2 onwards."* It is the Google Doc "The Algrowrithm" in his Drive. What
it says, and what it rules out here:

- **Effort is the constant.** 95% of the time, 0 to 3 reps from a true
  limit. So a blank RIR reads **0-3**, and a number is typed only for a
  deload or a technique block.
- **Reps travel down a range.** 8-15 over three sets is 13-15, then 10-13,
  then 8-10, with the load going UP each set. REPS is therefore a RANGE
  (`r` is text, `"8-15"`), and the plate shows the bands `bands()` works
  out (`hi - i*(hi-lo)/n`, rounded, which gives the file's own example
  exactly).
- **Set two onwards follow from set one, on the day.** Hit near the top of
  the range, go heavier; hit it, heavier again; pass it, a lot heavier. So
  nothing past set one is written, and set one's REPS are not sent either:
  the file carries `sets: [{kg, r: null}]` and TRAIN fills reps from the
  client's last session.
- **Load rises from performance, never the calendar.** The "+kg a week"
  step of 1.0.0 is gone (Tom chose to remove it). `val` no longer reads a
  `step`, the Progression dialog is gone, and a later week carries only what
  was typed into it.
- **"The problem with specific prescribed reps: it doesn't take into
  account what you can actually do that day."** That is the file's own
  line and the test for anything added here that prescribes a number.

## The board

- **A day is a lane (`mb-card`), an exercise a plate (`mb-plate`)** in its
  muscle group's colour: TRAIN's `excat.slot` when TRAIN has the group, and a
  stable hash of the name otherwise.
- **The bin is TRAIN's vocabulary** (`exercise` + `excat`), plus names from
  clients' logs (`cex`) and every name already in a program. Typing a name that
  is not there offers it as new, and a lane's own "+ exercise" box takes a
  typed name straight into that day.
- **Every drag has a menu route** (law 6): a click in the bin adds to the day
  last touched (ringed); a plate's menu has Move Up, Move Down and Move To; a
  day's has Move Left and Move Right. Right click and a hold open the same menus.
- **A day's name is text until it is clicked.** An input inside the draggable
  head took the press, so a day could only be carried by its edges.
- **The strip over the days counts that week's sets per muscle group**, the
  number TRAIN later counts.
- **WEEKS** is the whole block on one screen: each exercise across every week.
  A value typed by hand is bright and an inherited one is faded. A cell opens that week on the board.
- **PRINT** is a sheet per week for a client who does not use TRAIN. It is
  written in system colours (`Canvas`, `CanvasText`), because paper is white
  whatever the theme.

## The weeks

`n`, `r` (the range), `kg` and `rir` on the `fex` row are week one's.
`wk[w]` holds only what week `w` changes; anything it leaves out is the week
before's. `val(x, f, w)` is the one reader. A `step` on an old row is ignored.

- **An inherited value is a placeholder, never written** (law 4). A value
  typed into a later week is drawn in the accent, and its week button is
  underlined.
- **Follow Week N Again** (a week's menu, or one plate's) deletes that week's
  own changes, with UNDO.
- **Removing a week shifts every later week's changes up one.** Removing week
  one folds week two's values into the row. This was wrong on
  the first try (a stale `wk[1]` survived) and is checked.
- Rest and the note are the same every week.

## What goes out

- **Published, not sent twice.** Every change republishes the program into
  COACH's `cprog` as `f-<id>` with `src: 'forge'`, 400ms later, and at once on
  `pagehide`. `Rec.patch`, so a field COACH adds later survives. COACH lists
  it, shows it read-only, sends it and puts it on a client. It never edits it,
  because the next publish would write over the edit.
- **The flattened shape** is COACH's `days` list: one day per week per day,
  named `W2 · Upper A`, each carrying `wk` and its plain `day` name. Beside
  each exercise: `sets` (set one's load only, `r: null`), `n`, `reps`,
  `bands`, `rir` (always sent, `0-3` when blank), `rest` in seconds, `note`,
  `catName`. A 1-week program has no `W1 ·` prefix.
- **SEND** asks who. A client: their `cprog c-<pid>` is patched to this program
  (with a confirm when it would replace a different program), and the file is
  saved as `PROGRAM <name>.json` with id `c-<pid>`, the id COACH uses, so
  either app's resend replaces the same routine in their TRAIN. Anyone: the
  file only, id `f-<id>`.
- **COACH's own old library programs** are listed under "IN COACH · TAP TO
  BRING IN". A tap makes them FORGE rows (one week) and removes the COACH row,
  with UNDO. It never happens without a tap.
- **Deleting a program deletes its `f-` row too**, with UNDO. `tidy()` at start
  removes an `f-` row only when its program's tombstone is on this device.

## Watched (2026-09-24)

Headless Chromium at 1440×900 with a made-up client:

- a 4-week, 2-day program made through the dialog
- exercises dragged from the bin, clicked in, and typed into a lane
- week one filled as 3 × 8 · 100 kg · RIR 2 · 3:00, with a +2.5 kg step
- week 3 read 105 as a placeholder; week 4 overridden to 2 sets at RIR 4
- WEEKS showed 100 / 102.5 / 105 / 107.5, with week 4's changes bright
- `cprog f-` carried 8 flattened days with the right values
- SEND to the client wrote their `c-` row and saved the file
- TRAIN took the file as four routines named `· Week N`, and a resend with two
  weeks deleted weeks 3 and 4
- the routine line read `3 × 8 · RIR 2 · 3:00 rest`, and tapping it filled
  set one as 100 × 8
- the training screen read `Coach · 3 × 8 · RIR 2 · 3:00 rest`
- COACH listed it as `FORGE · 4 wk`, showed it read-only with EDIT IN FORGE,
  and its `fileOf` carried `n`, `rir`, `rest` and `wk`

Also watched: remove week 2 and week 1, move a plate across days by drag, reorder days by drag, print, delete and undo, and bring in a COACH program. `_review.html`
123 of 123 at 1440 and at 375, foundation 353 of 353. **Not watched:** a real
client's phone opening the file, and the print dialog itself (the sheet's
contents were read, `window.print` was stubbed).

Watched again for 1.0.1: "8 – 15" typed read back as `8-15`; the plate
showed `13-15 · 10-13 · 8-10`; a blank RIR drew `0-3` and was sent as `"0-3"`;
week 3 inherited 100 kg with no step; TRAIN's routine read `3 × 8-15 ·
13-15 · 10-13 · 8-10 · RIR 0-3 · 3:00 rest` and tapping it filled set one as
100 kg with the reps left to last time. `_review.html` 123 of 123 at 1440
and 375, foundation 353 of 353.

## Movement patterns and muscle groups (1.0.2, 2026-09-25)

Tom: *"I program in terms of movement patterns and muscle groups."* Settled
with him before building: a slot can be either, every exercise is tagged,
tags live in FORGE, an open slot is filled per client at SEND, and one left
open is picked by the client in TRAIN.

- **The patterns are data**: `forge.patterns`, ten to start (Squat, Hinge,
  Lunge, Horizontal Push, Vertical Push, Horizontal Pull, Vertical Pull,
  Isolation, Carry, Core; Tom's pick). Settings edits them one per line. A
  line whose name stays keeps its id, so a rename keeps every tag.
- **`ftag`, keyed by the exercise name lowercased**: `{name, pat, mus}`.
  FORGE's own, so TRAIN's `exercise` rows are never touched and a client
  never sees it. Set from a plate's meta line, its menu, or a bin row's menu
  (Pattern & Muscles…).
- **No tag, a guess.** `guessPat` reads the name against `GUESS` (order
  matters: a split squat is a lunge before a squat). A guess is drawn with a
  "?" in the bin and on the plate, and counts in the totals like a tag.
  Muscles with no tag are TRAIN's muscle group for the exercise.
- **An open slot is a plate with `slot: 'pat'` or `'mus'`**, `pat` or `mus`
  set and `name` empty, drawn "Any Horizontal Push" in italics. Made by
  "+ ANY" on any group head in the bin (drag or click). Fill With An
  Exercise… turns it into an exercise for every client; Make It An Open Slot
  turns an exercise back. The bin groups BY PATTERN or BY MUSCLE.
- **The strip counts the week's sets per pattern and per muscle.** A muscle
  gets an exercise's full sets for each muscle it works.
- **SEND to a client with open slots opens a fill list**: one box per slot
  (once for every week), their own logged exercises (`cex`) that fit
  suggested first, then the vocabulary. A blank box leaves the slot open.
  The picks are kept on their `cprog` as `fills` (by plate key, `fk`), and
  the next SEND of the same program starts from them.
- **The fill list waits for the client list's sheet to finish closing**
  (`afterSheet`). Opened in the same tick, it walked history off the page
  (root brief, Known traps).

Watched 2026-09-25, headless Chromium, 1440 wide, with a made-up client:
- the bin showed all ten patterns, each with + ANY, and every guess with "?"
- Back Squat dragged in; "Any Horizontal Push" dragged from its head; "Any
  Chest" clicked in from the muscle view
- the strip read Squat 3, Horizontal Push 3, No pattern 3, then Legs 3,
  Chest 3; tagging Back Squat Squat + Legs, Back added Back 3
- SEND to the client listed both slots with their own Machine Chest Press
  first; filling one sent `Bench Press` for it and left `Any Chest` open,
  and the page stayed in FORGE
- TRAIN (1.0.32 on main) showed "Any Chest … tap to pick", opened the list titled
  Any Chest filtered to Chest, took Cable Fly for both weeks, kept it
  through a resend, and LOG ALL skipped an unpicked slot
- the client's Chest category was not rewritten (see TRAIN 1.0.23)
- COACH showed and kept both slots
- `_review.html` 123 of 123 at 1440 and 375, foundation 354 of 354

## Client tabs (1.0.3, 2026-10-01)

Tom: *"Allow me to have client profile tabs."* Settled with him before
building: a tab holds that client's PROGRAMS, and the tabs run across the top.

- **LIBRARY, then a tab per client, then + CLIENT**, in a row under the
  header, drawn like BLOCK's tabs with FORGE's gold ring. A tab's number is
  how many programs are in it.
- **Which tab a program is in is `fprog.cid`**, the COACH client (`cperson`)
  it is for. None is LIBRARY. Every program made before this is LIBRARY's.
- **Which tabs are open, and their order, is the setting `forge.tabs`**, and
  the open one `forge.tab`. Both are written only when Tom opens, closes or
  moves a tab, never on open (root brief, Known traps).
- **Closing a tab keeps the client's programs.** + CLIENT opens it again with
  them in it, and the toast says so, with UNDO.
- **In a client's tab:** a new program is theirs, + FROM LIBRARY copies a
  library program in under its own name, and SEND reads SEND TO <NAME> and
  goes straight to `toClient` with no list. The program menu keeps Send To
  Someone Else… for the list.
- **The strip on the right of the row** says what they are ON NOW (their
  `cprog c-<pid>`, if it has an exercise) and when they LAST TRAINED (the
  newest date on any of their `cset` rows, as COACH's profile says it). The
  program they are on reads "on now" in the list. `cset` is in
  `IO.register`'s reads for this.
- **Copy To… and Move To…** on any program move it between tabs. Moving
  changes only `cid`; a copy into another tab keeps the name, a copy in the
  same tab is named "copy".
- **`?p=` brings its tab with it**, so COACH's EDIT IN FORGE opens a client's
  program in that client's tab.
- **The published `f-` row carries `cid` too**, and `pid` stays null, because
  COACH reads `pid` as the client a program is ON. COACH does not read `cid`
  yet: its PROGRAMS list shows client programs beside library ones. A COACH
  session can group by it.

Watched 2026-10-01, headless Chromium at 1440 with two made-up clients, every
step a real click: a tab opened from + CLIENT, the strip read nothing yet and
28 Sep, a library program copied in with its 3 days, SEND TO ANA CRUZ wrote
her `c-` row and saved `PROGRAM Ana Cruz.json` with no list, the strip and
list then said on now, LIBRARY showed only its own, each tab came back to its
own program, Close Tab kept her program and UNDO reopened it, Move Left,
Move To another client, the tabs and order survived a reload, `?p=` opened
the right tab both ways, and a new program in a client's tab was theirs. No
page errors. `_review.html` 142 of 142 in headless Chromium at 1280.

## Rep ranges and TRAIN's next weight (1.0.4, 2026-10-22)

- **A blank REPS box reads "last"**, as a blank load does: TRAIN copies the
  client's last session and there is no range for Next to load set one
  from. It read "8-15" until 1.0.4, which looked set when it was not.
- **One rule for FORGE's programs and TRAIN's own routines.** The range a
  plate carries goes out as `reps` and `bands`; TRAIN's Next reads set one's
  band from it (`TRAIN.topBand`, worked out the way `bands()` is here) and
  steps set one's load: past the band +2, in it +1, under it -1 (Tom,
  2026-10-22; `train/CLAUDE.md`, The next-weight rule). Change `bands()` and
  `TRAIN.topBand` together.

## Long and short days (1.0.8, 2026-12-16)

Tom: *"I want forge to able to handle "alternate" days like long and
short"*, with a sketch of four columns, a tall box over a shorter one of the
same width. Read as: every day can have a second, shorter version for a day
the client has less time, and the client picks one on the day. Not asked
first; built on that reading.

- **Off until asked.** `+ SHORT DAYS` under `+ DAY`, a day's menu or the
  program's menu (Add Short Days) sets `fprog.alt = {a: 'Long', b: 'Short'}`.
  Name The Two Versions… renames the pair (Gym and Home, say). Remove Short
  Days deletes every short exercise, with UNDO.
- **The same day, two lanes.** A short exercise is an `fex` row with
  `alt: 1` and the same `day`. In the code a lane is the day key, or the day
  key plus `SH` (`~s`) for the short one (`laneDay`, `laneAlt`), so add,
  drag, Move To and `place()` move a plate between the versions like any
  two days. Weeks, slots and fills work unchanged.
- **The board is two rows**, as he drew it: a CSS grid, long lanes on row 1
  stretched to the tallest, each short lane under its long one, all short
  lanes starting on one line. An empty short lane offers COPY LONG DAY
  (every exercise copied, to take out what the short day drops).
- **The strip counts the long days**, with SHORT DAYS n SETS beside it:
  a short day replaces its long one, so adding them counts one session twice.
- **What goes out:** each day becomes two routines, `Upper A · Long` and
  `Upper A · Short` (in `name` and `day`, so TRAIN's multi-week routine
  names carry it), long first. A short version with nothing in it is not
  sent. WEEKS and PRINT show both.

Watched 2026-12-16, headless Chromium at 1920x1080, real clicks: + SHORT
DAYS drew six lanes in two rows, COPY LONG DAY copied four, Remove took one
out, drag long to long and long to short, Move To Day 3 · Short, WEEKS and
PRINT listed both versions, Duplicate kept the short exercises, Remove Short
Days and UNDO, renamed to Gym and Home and the `cprog f-` row read
`W1 · Day 1 · Gym`, `W1 · Day 1 · Home`. No page errors. `_review.html` 238
of 238 at 1280. **Not watched:** TRAIN opening a file with both versions.

## Defaults and the compact card (1.0.9, 2026-12-19)

- **A new exercise starts at 3 sets since 1.0.13** (Tom, 2026-12-30: "Set Zef's
  sets to 3 instead, do that for everyone then we add volume as we go"). Every
  exercise in every program was set to 3 the same day.
- **Until then a new exercise started at 3-4 sets and 8-15 reps** (Tom: "make the
  default sets 3-4 and reps 8-15"), `N_DEFAULT` and `R_DEFAULT`, written on
  the row when it is added. Exercises already in a program keep what they had.
- **SETS takes a range.** `n` is a number or text like `"3-4"` (`readSets`);
  counts read `nLo`/`nHi` and print a range ("11-16 sets"). Bands use the
  low end. Sent as `n` (the low end, the sets TRAIN lays out) plus `nr`
  (the range); TRAIN (1.0.108) and COACH (1.0.36) print `nr` as "3-4 × 8-15" and still lay out `n` sets.
- **Too much vertical space** (Tom, with a screenshot): the column names
  sit once over each lane (`.pcols`), not on every card, and the card head is
  drawn 32px with its menu button still catching 44 (`mb-tap`). A card went
  from 144px to 109px.

## Scroll and NAMES (1.0.10, 2026-12-19)

- **A click never moves where he is** (Tom: "Forge is changing my scroll
  location when I click things, this should never happen anywhere"). Every
  write redraws the board, which came back scrolled to the top. `drawNow`
  runs inside `Mobile.keepScroll` keyed by program, view and tab, so every
  scrolled box is put back, and a new program or view starts at the top.
- **NAMES** (Tom: "a compressed view where its just the movement names"):
  the DAYS board with each card cut to its name, 34px tall (`.plate.min`).
  Drag, the menus and + exercise still work; the column names are not drawn.

## Sets and reps may be blank (1.0.11, 2026-12-28)

- Tom: *"it's okay for a workout I make to not have sets and reps. Because my
  clients have some level of stock knowledge"*, then *"when it's blank, don't
  show an empty field, just skip over it."* So nothing asks for them, and
  nothing downstream draws a gap for one.
- **A blank RIR reads 0-3 only beside sets or reps** (`rirOf`). An exercise
  with neither goes out as its name (and its load, rest or note if set); until
  1.0.11 every one carried "RIR 0-3".
- **One of the two reads whole**: "3 sets", "8-15 reps" (`setsReps`), never
  "3 × ?". TRAIN's `planText` and COACH's `planLine` say the same.
- **PRINT leaves out a column nothing in the day fills**; a day of names is a
  list with no headings.
- The boxes on the board stay: they are where he types. New exercises still
  start at 3 × 8-15 (his pick, 2026-12-30); clearing both is the blank.
- A program sent before this keeps its "RIR 0-3" until it is sent again.

## SHEET (1.0.14, 2026-12-30)

- Tom: *"Compare how space consuming forge is vs what I used to do in
  sheets"*, with a screenshot of each. Measured: 117px an exercise against his
  Google Sheet's 24, and 9 of 20 names cut. Read as "make it as tight".
- **SHEET is what FORGE opens in, every time** (1.0.15, Tom: *"This should
  actually be the default view, this is what I always wanted"*); the view is
  no longer remembered. One 24px row (`--row`, 44 on a touch screen) an exercise: name, SETS,
  REPS, then `+ exercise` and Total sets at the foot, as his sheet had them.
  DAYS, NAMES and WEEKS are unchanged; a week opened from WEEKS goes back to
  whichever of SHEET and DAYS was last used.
- **A day is as wide as its longest name** (cut only past about 300px).
- **KG, RIR and REST are drawn only in a day that has one** (`sheetCols`), or
  everywhere after Show KG, RIR And Rest in a day's or an exercise's menu
  (`forge.allCols`). A blank cell is empty: no "last", "0-3" or dash.
- **Not on the row:** the rep bands, pattern and muscles are in the name's
  tooltip. A note is a corner mark. The menu is the three dots on hover, or a
  right click; dragging is by the name.
- **Enter and the arrows move down a column** (`sheetKeys`), Tab across; past
  the last row is `+ exercise`. The total updates as each number goes in,
  because the board itself waits for the box to be left.
- **Estimated time** under Total sets (1.0.15): sets × 3 × 1.15 minutes, Tom's
  formula, rounded (`estTime`). A set range gives a range; no sets, no row. Shown
  only here, never stored or sent.
- Drew on IronTrack (columns shown per program) and Jspreadsheet CE (the keys).

## Supersets (1.0.16, 2026-12-30)

- Tom: *"build super set functionality"*. An exercise's menu has Superset With
  <the next one>, With <the one before>, and Take Out Of Superset. Members read
  A1, A2, then B1, B2, in every view and in print.
- **`ss` on the `fex` row is a shared id, and only neighbours count**
  (`ssRuns`): two or more in a row with the same one. So removing or moving one
  away undoes it with nothing to tidy. `place()` joins an exercise put between
  two members, and clears `ss` on one carried away from its own.
- **Out it goes as a letter** (`ss: 'A'`) in `cprog` and the file. COACH's `PLAN`
  and TRAIN's must both list `ss`, or it is dropped on the way.
- The settled "no supersets" of 1.0.0 is over. Estimated time is unchanged by
  one: Tom's formula counts sets.

## Open

- The reverse shelf (`coach/CLAUDE.md`, client files item 2) will carry the
  same bag. When it is built, SEND should use it and keep the file as the
  fall-back.
- The icon (an anvil, gold) was picked by the build session. Tom picks icons
  (`shared/CLAUDE.md`, App icon rework); swap it in `shared/icons.js` and rerun
  `tools/make-icons.html` if he wants another.
