# TRAIN

The training log. A faithful reproduction of FitNotes v25.1 on the Motherbase
foundation, wearing Motherbase skins.

This brief governs `train/` only. It obeys the master brief at the repo root and
may add rules but never contradict them. Where the two disagree, the root wins
and this file is the bug.

**This is the rules. `HISTORY.md` beside it is the diary**: what was built,
what Tom said and what was watched. A rule ending `(HISTORY.md: <heading>)`
has its story under that heading. Most of this brief moved there on
2026-10-21, at 67 KB.

## The mission, stated plainly

Four and a half years of FitNotes, 12,370 sets: **he will not move until TRAIN
does everything FitNotes does** (Tom, 2026-09-14). **FitNotes is where TRAIN
started, not a rule** (2026-09-15): what trains him better wins, and a change
goes in Deliberate departures. **"I don't workout, I train"**: a session has a
name and a block, a repeat says how much stronger it was, records restart with
each block. It says session and training, never workout.
(HISTORY.md: The mission, stated plainly (the brief's version, 2026-10-21))

## Provenance

Read out of FitNotes v25.1 and his own backup; nothing of its code or images was taken, and never may be. (HISTORY.md: Provenance)

---

## Ownership

TRAIN writes these types. Ownership means TRAIN is responsible for the shape;
see the root brief on many writers. Every edit merges into the row as it is
(`TRAIN.patchRow`), never rebuilds it from a list of fields.

| Type | Key | Payload |
|---|---|---|
| `excat` | category id, the slug of its name | `{name, slot, ord}` — a muscle group. `slot` is a theme colour slot, never a hex, and there are only twelve |
| `exercise` | exercise id | `{name, cat, kind, inc, rest, unit, fav, note, graph, also, gdef, setup, bar, wu, assist}` |
| `set` | timestamp id, or `fn<id>` from FitNotes | `{ex, kg, r, u, done, plan, pr, prf, dist, dur, note, ord, warm, su, sn, at, in}` — **one row per set**; `sn: 2` puts it in the day's second session, none is session 1 |
| `session` | `''`, or `'2'` for the day's second session (same fields; `start`/`end` and the block read session 1 only) | `{start, end, note, from, order, name, vs, tags, energy, pump, quality, pday}` — the day's timer, comment, the day it was copied from, the exercise order he set, the session's name, a day he picked to compare it with, how it went (context tags, three 1 to 5 ratings), and the routine day it was started from |
| `phase` | phase id | `{name, start, end, program}` — a training block. `end` is optional; `program` is the routine or FORGE program its days come from (1.0.71) |
| `sgroup` | group id, dated | `{name, slot, ex:[ids], jump, resthold}` — a superset |
| `program` | program id | `{name, ord}` — a routine |
| `progday` | id | `{program, name, ord}` — a day within a routine |
| `progex` | id | `{day, ex, ord, fill, sets:[{kg, r, u}], plan, slot, range}` — an exercise in a routine day; `plan` is the coach's target, `slot` an open slot with `ex: null`, `range` Tom's own rep range on a routine built here (`"8-15"`, none copies last time) |
| `goal` | goal id | `{kind, ex, kg, r, u, title, from, to, ord}` |
| `setting` | `train.*` | configuration |

Plus one shared write: **`tick`**, covered below.

**Why `program` and not `routine`:** BLOCK already owns `routine`.

**Why `phase` and not `block`:** BLOCK is another app in the suite, and it has
nothing to do with training beyond a training block ticking when TRAIN has data
(Tom, 2026-09-14). On screen it is a training block.

**Plates and bars live in `setting`** (`train.plates`, `train.bars`): they
describe the gym, not the training.

### Fields worth knowing

- `set.kg` is always kilograms, `set.u` the unit typed; `exercise.wu` is the
  exercise's own unit. **Never read `exercise.unit` as a unit.** `set.dist` is
  kilometres, `set.dur` seconds.
- `exercise.inc` is a chosen step only by `TRAIN.ownInc` (1.0.63).
- **`set.done` is his tick and nothing else; `set.plan` is the app's** (1 on a
  set TRAIN wrote). A plan is not work until ticked or UPDATEd (`TRAIN.counts`).
- **A warmup is `set.warm`, else its comment**, worked out at index time, never
  written back; a stored 1 or 0 beats the comment. Warmups count in every total
  (1.0.50), never as records or in set-N comparisons. **A split set is read
  from its comment only.**
- `set.su` is the setup a set was done with (`exercise.setup` lists the
  fields). `set.pr` is recalculated, never trusted. `exercise.also` maps other
  groups to a fraction. `session.order` exists only once he has moved one.

### Settings (`train.*`)

The full list, with what each holds, is in the diary. **On by default is read
`!== 0`, off by default `=== 1`**; mixing them turns a default the wrong way
for everyone who never opened Settings. **Reps may carry a fraction** (8.5;
`TRAIN.readReps`, `TRAIN.showReps`); a partial rep counts down for a rep max.
(HISTORY.md: Fields and settings (the brief's version, 2026-10-21))

### What TRAIN does not own

**Body weight and measurements.** STATUS owns every daily measurement. TRAIN does
not build FitNotes' Body Tracker.

---

## The rules are `shared/train.js` (1.0.131, 2027-01-02)

Moved out so an iPhone app can run them as they are (Tom: "Can we start
preparing for that now"). **Change what TRAIN knows or decides there, and how
it looks here.** A `TRAIN.` function named in this brief is in one of the two:
grep both. The page loads it last of the shared files and adds its screens to
the same `TRAIN`.

- No document, no `UI`, `Mobile`, `Sfx` or `Chart` in it; `_smoke.html` fails on
  one. A rule that needs the screen redrawn calls `TRAIN.changed()`.
- `TRAIN.holdBig` still wraps the ones in `TRAIN.BIG`, from the page.
- **Writing the log is there too** (1.0.132, the file's last section): SAVE, the
  tick, routines, warmups, copying, deleting, END SESSION. Each call writes the
  rows and says what happened (`saveSet` hands back its key and record, a delete
  its `undo`); the page draws, buzzes and words it. Never write a `set` row from
  the page again.
- Still mixed with drawing, so still in the page: the FitNotes file, sending to
  the coach, and the goal, exercise, block and session time dialogs. Split each
  when an iPhone screen needs it.

## The log behind the screen (1.0.128)

Tom, 2026-12-31: "Train just took 10 seconds to open on my phone". An open
reads only the types in `MB_READS` (top of the file) and the last 90 days of
sets; the rest of the log lands a moment later (`Rec.landed`, then `bootLog`).
So an open costs what 90 days cost, however long the log gets.

- A new type TRAIN reads goes in `MB_READS`; `_review.html` fails until it does.
- Until `TRAIN.logIn`, `TRAIN.logFrom()` is the first day that is here. A
  screen that adds up the whole log goes in `WHOLE_LOG` and says "Loading your
  log". Work that needs every set goes through `TRAIN.whenLog(fn)`.
- An action that moves, deletes, or copies from older sets goes in `TRAIN.BIG`,
  which holds the press until the log is in. Ignore its return value.
- Never write a record, a seed or a fold before the log is in.
- If the phone cannot read the older sets (`logBad`), today still logs and
  nothing in `BIG` runs.

## The tick

Logging a workout writes a shared `tick` for the activity `training`, so BLOCK,
the habit tracker and the home screen know he trained.

Tom's rule: **if TRAIN says a training day is ticked, it is ticked.** TRAIN
re-asserts rather than argues: every time a day's sets change it rewrites that
day's tick from the truth — ticked if the day has a set, not if it has none —
and TRAIN's write is always the newer one. Payload `{src:'train', qty:<sets>}`.

Moving or deleting a workout re-asserts both days. Verified 2026-09-14.

---

## On a client's profile (1.0.16)

`train/index.html?client=<pid>` is the same TRAIN pointed at one of Tom's
coaching clients; COACH opens it in a frame. The first inline script maps
every TRAIN type to COACH's (`set`→`cset`, `exercise`→`cex` and the rest) with
`pid|` on each key; with `CLIENT` null every call is the store's own.

- **A new TRAIN type goes in the adapter's table, and its `c` twin in COACH's
  `APP.types`**, or that part of a client's log lands in Tom's rows.
- **`Rec.merge` is never mapped**; an import there calls `TRAIN.mergeImport`.
- No `tick` or `activity`; no DATA tab; no Send To Coach; a new set's key gets
  `k-` (COACH bills it); `seedCats` never overwrites an exercise.
- **Every setting changed there is the client's** (`train.<pid>|<name>`); one
  they never had reads Tom's, except `seen`, `prRule`, `rest` and `share.<id>`.
(HISTORY.md: On a client's profile (1.0.16, 2026-09-22))

---

## Weight, distance and time

Every set stores the true value; display converts. **An exercise reads in its
own unit** (`TRAIN.unit(ex)`): the one picked in Edit Exercise (`wu`), else
the unit its latest weighed set was typed in (`TRAIN.lastUnit`, 1.0.102, Tom
2026-12-02: "native/ last set units so we can avoid awkward 5.7s"), else the
app's; a new set saves in it, so it holds. A total across exercises stays
in the app's unit. One decimal, unit plural (`4.0 kgs`); a length truncates;
rounding is display only, never written back. A bare number in a time field
is seconds; FitNotes distance is read as metres (unverified).
(HISTORY.md: Weight, distance and time (the brief's version, 2026-10-21))

## Exercise types

Six kinds, each the two fields it logs: `wr` `dt` `wd` `wt` `rd` `rt`, and since 1.0.81 a seventh, `t`, time only. Older
values `0`, `2`, `'weight_reps'` read as `wr`; `1`, `'distance_time'` as `dt`.
An imported exercise of any other type is read off what was logged against it
(`TRAIN.kindOf`). (HISTORY.md: Exercise types)

## Personal records

- **A set is a record while nothing has ever been heavier at that many reps or
  more.** Ties go to more reps, then the earlier set; `recomputePRs` walks the
  whole exercise. Weights compare at three decimal places. (HISTORY.md: Personal records, verified against his file)
- **A split set counts its effective reps** in every strength reading
  (`TRAIN.sr(s)`: the still-standing rule, rep maxes, estimated 1RM, block and
  session records, Top 3, GRAPH's 1RM and Max Reps, `setDelta`). **Every total,
  Most volume and the arrow's weight x reps half read `r`, every rep.** Where a
  split set's strength is stated it says so: "10 5 (counts as 14)".
- **Estimated 1RM is the suite's one formula** (`shared/e1rm.js`, decision D4, 2026-11-18): Brzycki, reps in reserve added when the set has them, reps counted at most 12; `e1rmMaxReps` still leaves out sets above it. Not the record rule above.
- **Records start again with each training block**; the stored `pr` is the
  all-time rule, block records are worked out when shown.
- **An assisted lift reads the right way up** (1.0.83, Tom 2026-11-16: "more
  weight there means more assist"). The weight is the machine's help, so
  less is stronger. `TRAIN.isAssisted`: the name says "assist", unless
  Edit Exercise's Assisted switch wrote `exercise.assist` 1 or 0. **Every
  reader of weight goes through one of three:** `TRAIN.wk(s)` (bigger is
  stronger, the help negated; every record rule, the five kinds, session
  records, rep maxes, goals, the session card's top set), `TRAIN.load(s)`
  (what the body moved: bodyweight minus help, null with no bodyweight),
  and `TRAIN.e1rmS` / `TRAIN.volS`, which read the load. **Volume: bodyweight
  minus help when a weigh-in exists, else left out**; no estimated 1RM
  without one, never a guess. Bodyweight is STATUS's `ev` weight for Tom,
  CHECK IN's `cval` `<pid>|weight` on a client, the weigh-in on or before
  the day, else the first after. Next weight steps the help DOWN when the
  band is beaten; the set arrow says "+20 lb help" and points down; GRAPH
  shows Least Help, and hides 1RM and volume with no bodyweight. A new
  reader of `s.kg` as strength uses these, never `s.kg` itself. `prRule` 4
  recomputed every record once. Not inverted: Add Warmups and the Set
  Calculator. (HISTORY.md: Assisted lifts (1.0.83, 2026-11-16))
- **Weight may go below zero on any lift** (1.0.85, Tom 2026-11-16: "the
  option to put negative weight for something like pull ups or negative
  weight anywhere actually"). The weight stepper's minus walks past 0; a
  typed `-` works where the keyboard has one (the iPhone decimal pad has
  none). -20 lb is 20 lb of help, so the plain number reads the right way
  up (-10 beats -20, 0 beats -10) and `TRAIN.wk` is unchanged. **A lift with
  any set below zero goes below** (`TRAIN.goesBelow`, `idx.neg`; an assisted
  lift too): its 0 is a real weight, and its load is bodyweight plus the
  number for every set, null with no weigh-in. **Every record rule asks
  `TRAIN.weighed(s)`, never `kg > 0`.** Max Weight and goals have no floor at
  0; a goal at or below zero fills only once met; Next steps freely below
  zero, and help never below none. `prRule` 5 recomputed every record once.
  Not handled: plates, Add Warmups and the Set Calculator ignore a negative.
- **Five kinds, five symbols** (`TRAIN.prKinds`, `TRAIN.prMarks`; icons
  `pr-life` trophy, `pr-block` medal, `pr-weight` barbell, `pr-reps` crown,
  `pr-vol` bars, in `shared/icons.js`). Weight, reps and volume are what the
  set was on its day and keep their symbol after a later set beats it; a set
  shows every kind it is, gold, 12px under the numbers on TRACK so the row
  stays 44px. The records sheet ends with the key.
- **A movement's first session earns no records of any kind** (Tom,
  2026-11-09: "Don't count PRs for a new movements first session";
  `TRAIN.firstDay`): no trophy, medal, barbell, crown, bars, save sound or
  card line, but its sets still set the bar. A waiting suggestion is never
  a record. **Barbell and crown are against everything before the set**:
  heavier than the heaviest earlier set with at least these reps; more reps
  than the most at this weight or heavier. (HISTORY.md: First sessions, ghosts from last time, a warmup switch (1.0.82, 2026-11-09))
(HISTORY.md: Personal records (the brief's version, 2026-10-21))

## Training, not working out

Built 2026-09-14 from Tom's answers. All of it sits on top of FitNotes; none of
it replaces a FitNotes screen.

### What a comment says

Warmups and split sets come **only from a set's comment** (Tom); nothing is
written back. A warmup says "warmup", "warm up" or "wu"; a hand mark beats it.
A split set is numbers that add up to the reps: `10 5` short rest, `10,5`
under thirty seconds, `10+5` long rest; numbers that do not add up are not a
split. **Strength counts a split by `TRAIN.effReps`**: later parts at 80, 50
or 0% by the rest before them, guesses he can change, never more than the
reps; kept on the index as `er`. (HISTORY.md: What a comment says (the brief's version, 2026-10-21))

### What counts

A set counts unless it is a plan still waiting (`TRAIN.counts`). His 1,099
unticked FitNotes sets count: they carry no `plan`. A copied or routine-filled
set is not work until it is ticked or pressed UPDATE on, **on any day** since
1.0.78 (until then a past day's untouched plan counted, so a suggestion became
logged training at midnight). A set he typed and saved is work the moment it
is saved, box or no box. Warmups count (1.0.50). Every reader of sets uses the
same rule: COACH (`setCounts`, its billing too), `range.js`, SHEET, the home
screen's `setCounts`, the training tick's qty, last time and History.

### Training blocks

A `phase` row: a name, a start, and an optional end. A block runs until the next
one starts, or until its own end. The session strip under the date shows the
block and its week number. Deleting a block keeps every session in it.

**TRAIN does not read chapters** (`shared/chapter.js`). Tom, 2026-11-16:
"Train doesn't directly care about chapters it operates in blocks". Records,
comparisons and counts stay on training blocks; a new chapter offers no
block, and TRAIN is not in `Chapter.APPS`.

### Names, and how much stronger

- A name locks nothing, a copy carries it, and **a number on its end is
  dropped when matching** (`TRAIN.nameKey`: Back 1, Back 2 and Back are one
  session).
- **A copied name gets the next number in its block** (`TRAIN.seriesName`,
  1.0.99, Tom 2026-11-30: "Always put a number in sequence for the copied
  movements"): Legs copied is Legs N, N the days of that name in this
  training block counting this one; a new block starts at 1, no block counts
  all of them. A name already on the day stays.
- **Each exercise is measured against** a day he picked (Compare With A
  Day), else **the last time that exercise was done, whatever the session
  was called** (1.0.80, Tom 2026-10-24: "Most recent wins"). A same name or
  the copied-from day only labels why (`why`), never picks an older day.
- **A past day says so on TRACK** (`.pastday`, a GO TO TODAY button), and
  **a resumed app moves to the new day** (`TRAIN.catchDay`, on show and
  every minute) when it was on the day that ended, unless a set went in on
  it in the last three hours. A day he picked stays.
- **Working set N against working set N**, warmups out of both sides. The
  change names every part that moved: `+5 lb · −1 rep · +1.5%`. A split set
  against a straight one gets no direction.
- **Nothing may need a name** (Tom, 2026-10-05): an unnamed day is the same
  session as one sharing half the exercises, or 60% the same muscle mix
  (`TRAIN.likeDays`, `TRAIN.sameSession`). A new feature that reads
  `session.name` must work without it.
(HISTORY.md: Names, and how much stronger)

### The session card

- At the end of every day with work in it, facts only. **Totals are set
  against another day only when it is the same session.** Records are what
  was a record on the day; a first time is not one.
- **SHARE PICTURE** is `IO.share`, a 1080 x 1920 story, no TRAIN mark. **The
  FRAME layout follows Tom's rules of 2026-10-02 over any style rule**: nothing
  in the middle, the full height used, condensed, not blocky, no sideways
  text, no all caps, "x sets x% higher", no RESULTS heading, at most
  `FRAME_PRS` PRs and never "Block PR", weight, sets, reps and time on one
  line at the bottom.
- **A lift can be switched out of what he shares** (`share.<id>`): its name and
  numbers go, the totals stay the whole session. **A lift that went down is
  never shared** (`TRAIN.wentDown`), for everyone, with no switch; its sets
  still count. Share As Text follows both and is working sets only.
(HISTORY.md: The session card)

### The week

Analysis opens on WEEKLY: sessions, sets, reps and volume, then sets per muscle
and HIT, the number of sessions that trained it. **Two muscle views** (1.0.91,
Tom 2026-11-16), a switch under the week's dates, kept in `train.musView`:
DIRECT SETS (the default) counts each real set once toward the lift's main
muscle, whole numbers; WEEKLY VOLUME counts every muscle a set trains by its
share (a chin up: Biceps 1, Lats 0.8), with decimals. The card, the session
card and the eight weeks follow it. **What a lift trains is `TRAIN.musOf`,
which asks `shared/muscles.js` `Muscles.forLift`**: the lift's own `mus`, then
FORGE's `ftag`, then the master list, then its group. FORGE asks the same, so
they cannot disagree. Edit Exercise's Main muscle and Side muscles fill from
the name until changed; a change writes `exercise.mus` ({Muscle: share}) and
wins everywhere; GO BACK TO THE NAME clears it. **Edit Exercise has no Category picker** (1.0.104, Tom 2026-12-05: "Why is there category and main muscle"): the group follows the main muscle by the sort's rule (`TRAIN.fileGroup`), shown read-only as "Filed under", written on SAVE (`TRAIN.catForGroup`). Only a lift with no main muscle on the master list picks a group, from the non-muscle groups (`TRAIN.freeCats`: P/Rehab, Cardio, his own). Do not put the picker back. (HISTORY.md: Group follows the main muscle (1.0.104, 2026-12-07)) `also` is read only for a
lift no rule knows. Muscles are coloured by region (`Muscles.slotOf`).
**Groups follow the master list** (1.0.91): Sort Into Groups moves each lift
to the group the list files it under (a muscle, or Prehab as P/Rehab), never
one already in a muscle group its own shares include, makes groups he had
deleted, and deletes groups left empty that are not a muscle, Prehab or
Cardio (Back, Chest, Core, Legs, Shoulders, Forearms); UNDO brings them back. **No Adductors group** (1.0.93, Tom): Adductors still counts as a
muscle and an adductor lift files under Glutes (`Muscles.FILE`); the
forearm muscles are Forearm Flex. and Forearm Ext.
Offered once more (`sortSeen` 2). A new log is seeded and sorted at once.
Tidy suggests the list's group first. Below it, eight weeks of sets per muscle. **No targets**, at Tom's
request: "I'd rather be told how many times I hit a muscle, I'll know if I need to
hit more." 1.0.94: Edit Exercise shows a lift saved with an old forearm name as the new one, and picking Adductors as the main muscle files it in Glutes.

### Profile

Menu, Profile, or the menu's header. How long he has trained, all-time sessions,
sets, reps and volume, the current block, All-Time Records, Block Records, and
every block with its sessions. Records screen: THIS BLOCK and ALL TIME, shown once
a block exists.

### Setup

An exercise carries the setup it needs, named by him, each a **toggle** (Straps)
or a **setting** (Seat height, Back pad). **Each set records its own**, because
straps go on after a couple of working sets. (HISTORY.md: Setup on one line, and three setup bugs (1.0.84, 2026-11-16))

- **Nothing goes above WEIGHT on TRACK** (Tom, 2026-11-16: "We want as
  little data as possible before the input for weight and reps"). The
  stepper box starts with its WEIGHT label. Under SAVE come the logged sets
  and nothing else (1.0.101, Tom 2026-12-02: "So much clutter, hide these
  behind set comments"). The faded last-time line and the coach's line sit
  at the top of every set's comment box (`contextLines`); a last-time set
  pressed there closes the box and loads as ghosts. Do not put them back
  on TRACK.
- **The bar starts right under the status bar** (1.0.101, Tom: "reduce the
  black space at the top a bit more"): header padding is the notch inset or
  `--s-2`, never both, `--s-1` under it, and `main` starts `--s-2` down.
- **Last session's comment shows faded on today's same working set**
  (`.ghostnote`, 1.0.88; Tom: "last set's notes to show up as faded out
  text so it's clear that this is last session's notes ... unless
  anything is written, just keep it there"): set N against last time's
  set N, warmups out, muted and slanted, never stored. His own comment
  replaces it; the comment box shows it as the placeholder.
- **Phantoms: the same set in the last one or two sessions** (`TRAIN.phantoms`,
  1.0.123, Tom 2026-12-31: "a toggle to show the last 1 or 2 sets as phantoms
  in this empty space ... we can see if we were below par last time, comments
  will remain in history view"). TRACK's More or Settings, Show Last Time: Off,
  1 or 2 sessions (`train.lastSets`; none is 1, for clients too since 1.0.124: Tom, "on by default").
  Set N against set N, as `againstSet` pairs them. **A phantom takes the
  place of last time's comment only; today's own comment always prints**
  (1.0.126, Tom: "Why are my comments not visible", after 1.0.123 hid both):
  beside one phantom on a wide window, else on a line of its own. A red
  mark on last time's says it was below the session before it: `setDelta`
  down and not `volUp`. The setting is the one the store adapter does NOT
  give each client (`LOOKER`): one switch for Tom's TRAIN and every client in
  COACH. On a phone the row has no pixel to spare: re-measure at 390 and 360.
- **Setup is not on TRACK** (1.0.100, Tom 2026-12-01: "Remove setup options
  in the main view its too clutter"). It is one sheet, **Grip, Stance &
  Setup**, from a tap on the exercise's name, More, or a set's comment box.
  From TRACK it is exactly what SAVE or UPDATE records; from a comment box it
  is that set, written as he taps. Do not put it back on TRACK.
- **The next set takes the last set DONE today, with or without setup**: a
  set with everything off says off. **A session starts on the LAST set's
  setup, not the first's** (1.0.130, Tom 2027-01-01: "Only my last set was
  seated but unless I update set up then treat all sets after as the same").
  A planned set not yet done says nothing (`TRAIN.lastSetup`). Sets filled
  from last time come in that one version (`TRAIN.fillSetsOf`), and a version
  changed on the last set he did, in its box or by UPDATE, turns the waiting
  ones over too; sets he did are never touched.
- **A comment that names a setup is the setup** (`TRAIN.noteSu`, 1.0.130, Tom
  2027-01-01: "A manual comment must change the setup"). "Seated" typed on a
  set makes it seated, and what comes after follows (`TRAIN.setupFollows`).
  A word counts when the lift keeps that kind of setup, or when the whole
  comment is setup words; "10 2", "not seated", "close to failure" and two of
  a kind change nothing. Read on DONE only, never on old or imported
  comments. The row says a word once (`TRAIN.sayOnce`).
- **Tapping a set he did loads its exact setup, none included**
  (`loadDraft`), so UPDATE can never stamp the line onto it; once nothing is
  selected the carried setup comes back (`TRAIN.suFromSel`). A past set's
  setup changed in its comment box moves the line only if that set is the
  one the line shows.
- **The sheet saves as it goes**: a tap is enough, no field to make first.
  A name he adds saves on ADD or Enter, a removal has an UNDO, and a set
  keeps what it recorded when a field is removed.
- **A set row says only what CHANGED in setup** (`setupDiff`, 1.0.87; Tom,
  2026-11-16: "unless anything changes, then it just holds on from the last
  set", so the room goes to comments): "Straps", "Straps off", "Seat 5",
  "Seat off". The day's first set says its whole setup. A suggestion not
  taken says nothing and is not the set before.
- **A suggestion ticked done records the carried setup** (`TRAIN.carriedSetup`),
  as UPDATE on it does. A set with no `su` reads as everything off.
- **A set's comment and setup words open its comment box** on a tap (Tom,
  2026-11-16: "edit the text by clicking on the text, not just the text
  box"), as the bubble does; the rest of the row still loads the set, and a
  hold anywhere still lifts it.

### Versions: grip, seated or standing (1.0.115)

Tom, 2026-12-29: "we do need a way to go about when to delineate different
grips, seated or standing ... We want to know when we're stronger and of
course, changing context does add noise to the data, but we also want things
to be organized on the input end." And of Setup: "people are confused also by
it." His backup that day: setup on 2 of his 292 lifts and 1 client's, every
field of them a version (Stance, Seated, Isolateral), none a strap or a seat.

- **Different equipment is a different exercise** (dumbbell, cable, barbell,
  machine): the numbers do not compare. **Grip, position, width, sides and
  attachment are versions of one exercise** (`TRAIN.VERS`). Straps, belt and
  seat are setup, noted and never compared.
- **A version is compared only with itself**: records of all five kinds, the
  first-session rule, last time, the ghost comment, fills and copies. The
  coordinator chose this while Tom was away; he has not confirmed it. **Any
  reader comparing sets of one lift asks `TRAIN.verOf(s)`** (`vsFor`,
  `lastSetsOf` and `firstDay` take a version; `againstSet` walks a day).
  Totals, goals, the week and the Records screen's list are the whole lift.
- **Stored where setup was**: a field on `exercise.setup` (`kind: 'pick'`,
  `v: 1`, `def`) and a word in `set.su`. A field he made by hand with a
  version's name counts as one (`TRAIN.verGroup`); `v: 0` never does.
- **Type** (`v-kind`, 1.0.122) is a version with his own words (Rings, Rack):
  machines and bars he joined on the clean-up page. Shown only on a lift that
  has it. `tools/backup.html` `joinOwn` made them, and `train.liftMoves` moves
  sets that sync late onto the kept lift.
- **An unmarked set reads as** the field's `def` ("Count as", asked in the
  sheet), else what the lift's name says, else "Not marked", a version of its
  own. Never guessed, never written onto an old set.
- **A suggestion carries its version** (`su` on a `plan` set). Switching
  version turns the waiting ones into that version's last sets
  (`TRAIN.versionChanged`); a set he did is never touched.
- The name in the bar says the version. HISTORY, GRAPH and the records panel
  have a chip per version once there are two (`verBar`, `TRAIN.histV`).
- **Merge Into offers to keep the old name's version** on the moved sets
  (`mergeExercise(from, to, mark)`), and a new lift that is only a version of
  one here offers that lift first (`TRAIN.verLifts`).
- COACH and SHEET work out their own records and still read a lift as one.

### One set, shown under two lifts (1.0.121)

Tom, 2026-12-30: "I don't want a set taken away from my record that day. What
about let a DB Bicep Curl Set with Cable in its set notes ALSO show up as a
set under the cable curl movement?" and "we'll keep these entries seperated
but now set comments would allow proper logging".

- **The comment decides** (`TRAIN.alsoOf(exId, note)`): it names another lift
  he already has, by swapping or adding a word of `TRAIN.ALSO` (dumbbell for
  cable, seated for standing, one arm, close). A lift that does not exist is
  never made. "not cable" and "close to failure" name nothing.
- **The row never moves and nothing is copied.** The index marks it `as` the
  other lift and lists a view of it there (`via`). `set.also` 0 turns it off
  for one set, from the switch in its comment box.
- **Which list to read:** `historyOf` is the lift's own rows, and anything
  that writes, moves or deletes reads only that. `everyOf` adds the views
  (HISTORY, set counts). `likeOf` / `likeOn` are for comparing: records, last
  time, fills, goals and graphs read it, so 30 kg of cable is never a dumbbell
  record. A day, a week and every total read `byDate` and count it once.
- `set.pr` on such a row is the other lift's record. Counting records only
  there is our choice, told to Tom.
- COACH, SHEET and HOME do not know about it: they show the set where it was
  logged.

### Two sessions in one day (1.0.103)

Tom, 2026-12-05: "a provision to be able to have 2 distinct training
sessions within 1 day, each with their own label and context notes".

- **Session 2 is a second `session` row, key `'2'`; its sets carry `sn: 2`.**
  No `sn` is session 1, so nothing logged before moved. `TRAIN.snOf`,
  `TRAIN.snKey`, `TRAIN.twoSess`. **A new field on a set goes in
  `reindex`'s named list** (`sn` was missed on the first try and every set
  read as session 1).
- **The lit session takes new sets** (`TRAIN.activeSn`, `TRAIN.stampSn`):
  the one he last pressed, else session 2 on opening a day that has one.
  Its strip wears an accent outline; the picker's title names it. Every
  writer of a new set on the day stamps it (`addSet`, `writeFilled`,
  `addWarmups`, `copySetsTo`); `TRAIN.mineOn` is a lift's sets in the lit
  session, and TRACK, Next, autofill, routines and Remove Exercise read it.
- **Add Second Session** (the strip's menu and the day's More); **Join Into
  Session 1** moves its lifts back and appends its name and notes to session
  1's comment, with UNDO. A lift's menu has **Move To Session N**. Each strip
  opens its own SESSION sheet (name, notes, tags, ratings) and keeps its own
  exercise order.
- **Per DAY, unchanged:** records, set-vs-last-time, the session card and
  share picture (titled with session 1's name), the week, the tick, timing
  and the block. Copy Session keeps two sessions as two; a one-session day
  copies into the lit session. Move Session and Delete Sessions carry row
  `'2'`.
- COACH needed nothing: the adapter maps `'2'` to `<pid>|2` like any key.

### Hold, copy, fill, step (1.0.103, Tom 2026-12-05)

- **HISTORY: hold or right click a set** for Copy Set To Today and Copy N
  Sets To Today; each day's ⋮ copies all of them. Numbers, **the comment**,
  the stored warmup mark and setup, as suggestions (`TRAIN.copySetsTo`).
  The day's own Copy Set keeps the comment now too.
- **A movement picked by hand opens with last time's working sets** as
  suggestions (`TRAIN.autoFill`, only from the picker, only when it has none
  in the lit session). Settings, Fill From Last Time (`autoFill`, on).
- **Hold + or −** to repeat: three single steps, then double, then five at a
  time (`HOLD_MS`, `HOLD_STEPS`); the click ending a hold is not a step.

### Asked about, and turned down

Plateau notices, weekly set targets, and goals tied to sessions. Tom said no to
each on 2026-09-14. Do not add them back.

---

## Which day a week starts on

FitNotes stores Java's `Calendar` constant: **1 is Sunday, 2 is Monday.** His file
says 1 and his calendar starts on SUN. An earlier version of this file read 1 as
Monday.

---

## The importer

- **A `.fitnotes` backup is read here, in plain JavaScript, offline.** It
  merges (stable ids, `updated_at` from the training date: twice writes
  nothing), in chunks of 400, clears unused starters, and is one way. Strong,
  Hevy, JEFIT and FitNotes CSV also import. Body weight never.
- **Paste From Notes** (`TRAIN.parseNotes` reads, `importNotes` writes,
  `undoNotes` undoes): a date line starts a day, a name with no sets is a
  session comment, a setting with a number is never a name or reps
  (`NT_SETUP`), names match this log by words, keys are `nt-<date>-<n>`, not
  billed. **The 31 set shapes are table-tested: change a rule, re-run the
  table.**
- **Importing is in Settings only**; `&import=1` opens the panel once, and on
  a client's profile it names whose log it is.
(HISTORY.md: The importer (the brief's version, 2026-10-21))

## Where things live on screen

FitNotes' layout is the reference, in Tom's words: session and training where
FitNotes says workout. The day's More starts Name Session and Describe
Session, above Settings. **Copy Past Session is the calendar with a confirm**
(1.0.69): it copies that day's exercises with each one's latest sets and
comments, unticked, and never a day he did not pick.
**Every row that can be changed has a menu** on a long press and a right click,
and a visible way in (a ⋮, or the screen's More). **Summaries are facts, never
verdicts.** **An exercise's HISTORY shows every note** (1.0.79, Tom: "I should
be able to select and see past session notes from this screen"): a set's
comment in the gap beside its numbers, the day's session comment under its
date, and the date opens that session. Never a hover. (HISTORY.md: Where things live on screen)
**The day's list prints every set's comment the same way** (1.0.98, Tom
2026-11-24: "Let train notes show up when looking at history for all"): in
the gap beside its numbers, for every lift of the day, never only a bubble.

## First run

One question: pounds or kilograms, pounds preselected, changeable in Settings.
Everything else has a working default.

## Category colours

A category stores a **slot**, not a colour: six theme chart colours, each in two
tints, twelve choices. `TRAIN.slotColor` returns a reference to the token
(`var(--data-3)`), not the colour it held, so switching theme recolours every
category immediately. Verified 2026-09-14 by switching skins with a calendar open.

---

## Deliberate departures

A change from FitNotes still gets a row in the departures table, so the record
stays whole. (HISTORY.md: Deliberate departures)

### The rest timer

It **recovers rather than pretends.** The moment it started is stored (in
`train.rest`, through the store), and the time left is always recomputed from the
clock, so coming back to a suspended tab shows "+0:40" over rather than resuming
where it froze. With Keep Screen On the tab is never suspended, so it rings.
Keep Screen On uses the browser's Wake Lock and says so in Settings where the
browser does not support it.

---

## What is built

Everything FitNotes v25.1 has, plus the training layer above. The area-by-area
table of what was built and driven in the browser, and the short list of what
was deliberately not built (a per-exercise weight unit, body weight above the
log, saved graph favourites, the calendar's detail panel), is in
`HISTORY.md: What is built, as of 2026-09-14`.

## The phone

- **Tom's iPhone 13 Pro in Safari** (390 x 844, about 664 tall with the
  toolbars). The Galaxy A10 is not a target. `vh` is too tall there; no
  vibration, the sound still plays; localStorage stops near 5 MB.
- Build from `shared/mobile.js` and `shared/ui.js`; redraw once per burst of
  writes; never render 12,370 sets (history pages by 100); the first paint
  never waits for the store.
- **On a wide window, side by side, never fold text** (1.0.47): CSS only, both
  queries start far past 390, and **the phone must not move**: check the 390
  screens are unchanged after any change there.
(HISTORY.md: The phone (the brief's version, 2026-10-21))

---

## For the foundation

TRAIN never edits `shared/`; a need goes here. Still open: **a note row on the
Share panel** (`options` are switch rows only, so nothing can say which lifts
were left out). Done: the story frame (2026-10-02), the five record icons
(1.0.75), SHEET counting split sets by effective reps (SHEET 1.0.4).
(HISTORY.md: For the foundation (the brief's version, 2026-10-21))

---

## Testing

Serve the repo, open TRAIN with a fresh `?cb=`, click it the way he would,
read the console, then `_review.html`; clear the store and stop the server.
The import test against his real backup (`Documents/FitNotes_Backup_...`) has
its expected numbers in the diary. **Always test:** an empty install logs a
set; importing twice writes nothing; pounds read back in pounds; a hold and a
right click both open a row's menu; a "wu" comment makes a warmup and a hand
mark beats it; setup carries to the next session; the session card, the week
and Profile fit 390px without sideways scroll. (HISTORY.md: Testing (the brief's version, 2026-10-21))

---

## Sends

- **When a set was done** (1.0.120, Tom 2026-12-30): `at` is the first tick,
  `in` the first SAVE, ms, written once in `TRAIN.stampTime`; off and on again
  keeps the first; none is written within 2 minutes of the last set of the
  same lift. Read with `TRAIN.setTime`. A session starts at its first set and
  ends on END SESSION (`TRAIN.endSession`); a later set opens it again; one
  forgotten 90 minutes ends at its last set (`closeForgotten`). Times are only
  written on a day being trained (`TRAIN.liveDay`).
- **After each session, by itself, once the client says yes** (1.0.120):
  `autoSend` 1 or 0, asked at the first end, only at the client address
  (`TRAIN.hasCoach`). `sendQuiet` posts the same whole log; `sentAt` lets the
  next open send what ended while TRAIN was closed.
- **Send To Coach always sends the whole log**, through the
  outbox (`Cloud.post`, `train@1`, `train@2`, `TRAIN.coachParts`); signed
  out it offers SIGN IN TO SEND beside SAVE A FILE, and the file stays the
  fall-back (hard constraint 4). (HISTORY.md: Send To Coach, over the shelf (the brief's version, 2026-10-21))
- **A program the coach sends lands on its own** (`TRAIN.fromCoach` through
  `takeProgram`), never with `CLIENT` set. From 1.0.106 (2026-12-18) it looks every 2 s until cloud.js is in, a minute at most; until cloud.js 0.2.16 `Cloud.inbox` was not a function and nothing ever landed (coach/CLAUDE.md, Programs reach their TRAIN again). Since 1.0.117 it then tells COACH it is in (`TRAIN.sayGot`; coach/CLAUDE.md, Arrived). (HISTORY.md: Sends through the outbox, and programs from the coach (1.0.41, 2026-09-30))

## Rules from the build sessions

Each is short here; its story is under the heading named.

- **Titles never clip** (`fitTitle`), and **a hold on anything with an order
  lifts it** (`holdToMove`): let go without moving and its menu opens. A new
  ordered list uses `holdToMove`, with the touch guard on the list from the
  start. **Saving a set never ticks it**; the rest timer starts from the tick
  box only, rings once at zero and goes. A set row is 44px. **Search is
  `TRAIN.nameMatch`, not typo tolerant on purpose.** No Legs and no Arms
  groups; a group's colour is `TRAIN.CAT_SLOT`; `fillCats` finds a group by
  name and moves no exercise; movements change group through the SORT
  sheet, Tidy, and Edit Exercise's main muscle (1.0.104). Plates ride the WEIGHT label on barbell lifts. Add Warmups writes
  `warm: 1, plan: 1`. Swipe a set left to delete, or hold it
  (right click with a mouse) and pick Delete Set. **No DELETE beside UPDATE and
  CLEAR** (Tom, 2027-01-01: "Remove this delete button"; 1.0.111 to 1.0.128). **The comment box has a
  Warmup switch** (1.0.82, Tom 2026-11-09): it starts as TRAIN reads the
  set and writes `warm` 1 or 0. Weight and reps on a TRACK row stand
  `--s-4` apart (the columns are inline, so their min-widths never apply). (HISTORY.md: The training screen, as Tom rebuilt it on 2026-09-24)
- **A redraw nobody pressed for never takes the caret** (1.0.97, Tom
  2026-11-22: "Something is fucking with my screen inputs"). `draw()` empties
  `#main`, and every store write from anywhere redraws, so live sync on a
  resume, the device note or a record pass threw away the box he was typing
  in and dropped the keyboard. While a typing box in `#main` has the caret
  and no press came in the last second (`TRAIN.pressAt`: a pointer or click
  on anything but a typing box, or Enter), `draw()` waits and runs when the
  caret leaves. **A handler that redraws from its own typing** (the records
  search) sets `TRAIN.pressAt` first, or it never draws. (HISTORY.md: Typing survives a sync (1.0.97, 2026-11-22))
- **Routines list his named sessions**; TRAIN opens on today's first waiting
  set; a save is silent unless it is a record. (HISTORY.md: Named sessions, and what opens first (1.0.26, 2026-09-25))
- **A FORGE program is one routine per week** (`prog-<id>-wN`); its target is
  `progex.plan`, shown, never logged; only set one's load is filled
  (the Algrowrithm). (HISTORY.md: A program in weeks, and the coach's target (FORGE branch 1.0.21-1.0.22, on main as TRAIN 1.0.32, 2026-09-25))
- **An open slot** ("Any Chest") is picked once for every week and survives a
  resend; a new exercise from a program reuses a muscle group by name. (HISTORY.md: Open slots, and a muscle group left alone (FORGE branch 1.0.23, on main as TRAIN 1.0.32, 2026-09-25))
- **A lift with sets is never left deleted** (1.0.92, `TRAIN.reviveLifts`):
  a starter comes back by its starter name, anything else as Unnamed lift;
  an empty set is no reason. **The stand-in is stamped `TRAIN.REVIVED`
  (2000-01-01), never now** (1.0.104, Tom 2026-12-04 on the iPad: "Some
  movements are unnamed entry"): live sync brings rows oldest first, so on a
  device still filling a set lands before its lift, and a stand-in stamped
  now beat the real lift when it came and spread over it everywhere. Any
  real copy wins over REVIVED, and it never passes a sync boundary.
  Dumbbell Pullover joined the Back starters the same day. A set changed on another device recomputes
  that lift's records. His data was cleaned 2026-11-16 (pound sets stored
  as kilos, orphan sets, doubles, the group sort) through the backup inbox.
- **Merge Into** moves every row onto the kept exercise with one UNDO;
  renaming or dropping a starter needs a `SEED_RENAME` or `SEED_FOLD` entry. (HISTORY.md: Merging two exercises, and starters renamed (1.0.35, 2026-09-25))
- **Tidy Movements** (exercise list More, `TRAIN.tidyOpen`, screen `tidy`)
  walks every movement needs-you first (no group, reads like a note, a wide
  or contradicted group, the rest by group); CHECKED, NEXT saves the group
  and type picked and stamps `exercise.tidy` (a date). Its rules read names
  only and never know one person's movements; a brand machine is never the
  same as another brand or an unbranded one. A + group is made only when
  picked; Prehab is renamed P/Rehab on open. Time only is a seventh kind,
  `t: ['t']`: a reader of `fieldsOf` must cope with one field. (HISTORY.md: Tidy Movements, and Time only (1.0.81, 2026-10-28))
- **Warmups count in every total**; records and set-N comparisons stay on
  working sets. A lift's GRAPH opens on Top 3 Sets & Total Work with a
  least-squares trend; the set 1 to 4 lines are hidden, not deleted. (HISTORY.md: Strength graphics and what a trend measures (1.0.49 to 1.0.59))
- **GRAPH's Volume By Set** (1.0.90, Tom 2026-11-16: "x axis set y axis
  volume"; `TRAIN.volBySet`, `drawVolBySet`): weight and reps lifts only,
  set number along the bottom, weight x reps up the side from zero, one
  line per session (last 8 in the period; newest the accent, the one before
  `--data-2`, older faded). Working sets that count, warmups out, weight
  through `TRAIN.load` (no load answer, left out, its number kept). Header:
  the newest session's total and its change, numbers only. A chip per
  session picks the line a tap or drag reads. (HISTORY.md: Volume By Set (1.0.90, 2026-11-16))
- **A set's green arrow** shows when it moved more weight x reps than set N
  last time or its estimated 1RM rose, **or, at the same weight, its reps were
  broken up better** (1.0.125, Tom 2026-12-31: "im not seeing arrows when the
  set segmentation is better": 17 3 after 16 4). That goes by `TRAIN.sr`, the
  effective reps, because the 1RM counts 12 reps at most and ties above that.
  HISTORY draws the arrow too since then, each day against the session before
  it. Records are unchanged. **Decided, not built**: a session
  crossing midnight stays on its start day; a comparison day only within 8
  weeks; total work per lift on the card. (HISTORY.md: The set arrow, and decided not built (2026-10-13))
- **Session context** is `session.tags` plus `energy`, `pump`, `quality` 1 to
  5; sleep is STATUS's; no "How did it go?" row; never on a shared picture. (HISTORY.md: Describe Session (1.0.65 to 1.0.66, 2026-10-18))
- **A new day slides in, a new screen rises**; a redraw of the same screen
  never moves. (HISTORY.md: Motion (1.0.67, 2026-10-18))
- **Inside COACH a back arrow leads the bar** (`#toCoach`, posts
  `coach-close`). (HISTORY.md: Inside COACH, one bar (1.0.68, 2026-10-18))
- **A set row shows its comment and changed setup**, never clipped: 12 down to
  8px, then wrap. (HISTORY.md: Copy from the calendar, names in a series, notes on the row (1.0.69, 2026-10-18))
- **A split set's later parts count by the rest before them** (80, 50, 0%,
  `train.split*`, guesses). (HISTORY.md: Split sets in strength (1.0.70, 2026-10-18))
- **A block can carry its days** (`phase.program`: a routine, a FORGE
  program, or a client's own). **No Next button** (Tom, 2026-12-29: "I don't
  want a next button in train"; 1.0.113): the app never names the next day. The
  empty day offers Start New Session, then Pick A Day Of <block>, a menu of its
  days in the routine's order (`blockDays`, `pickBlockDay`). A picked day still
  loads set one by `suggestFill`. (HISTORY.md: A block's days, in rotation (1.0.71, 2026-10-18))

## The next-weight rule (Tom's answer, 2026-10-22; 1.0.77)

Tom: *"Most sets is always a step higher, since we're meant to travel down
the range."* Picking a block's day sets set one's load from last time's first working set,
read against set one's band (the top of the range: 13-15 of 8-15 over three
sets, the Algrowrithm doc's own "a weight we think we can do 13-15 times"):

- **past the top of the band: +2 steps**
- **anywhere in the band, the top included: +1 step**
- **under the bottom of the band: -1 step**

A step is the exercise's increment (`TRAIN.increment`). Reps and every set
after set one are last time's. `TRAIN.nextSteps` is the rule, `TRAIN.topBand`
the band; no range, no rule, last time as it was. The doc ("The Algrowrithm",
his Drive) says only how to go up within a session (near the top heavier,
hit it heavier, past it a lot heavier) and nothing about under the bottom, so
the -1 is Tom's answer, not the doc's.

**Rep ranges, one rule for every routine.** A routine built here carries an
optional range per exercise: its menu's Rep Range (one box, blank copies last
time), stored as `progex.range`, shown on the row as "8-15 reps". A coach's
program (FORGE, COACH) carries `plan.reps` and `plan.bands` instead and is not
offered the box. `TRAIN.repRange` reads either, and the band is worked out the
way FORGE's `bands()` does (`hi - i*(hi-lo)/n`, rounded; `n` the coach's set
count, else the routine's predefined sets, else last time's working sets), so
the same range gives the same band in both apps.
- **The session strip is one 44px line**: name with the block under it, then
  `.sessnote` (comment, tags, ratings), never clipped; a tap opens one
  SESSION sheet. (HISTORY.md: Notes and context in the session strip (1.0.72, 2026-10-18))
- **`&block=new` or `&block=<key>` on a client's address opens the block
  dialog** and closing it returns to COACH. (HISTORY.md: Opened from COACH onto a block (1.0.74, 2026-10-21))

## Suggestions are ghosts (Tom, 2026-10-23; 1.0.78)

Tom: *"Make sure the numbers are more like guided suggestions more than
numbers that need to be overwritten."* Every number the app suggests (Next,
LOG ALL, a routine's fill, Copy Previous Sets, Copy Past Session, Copy Set,
Add Warmups) is a `plan` set, drawn muted in the list, and loads into the
steppers as a GHOST: the placeholder, `--text-muted`, never the value.
- **Typing replaces a ghost**, nothing to delete; a step from an untouched box
  starts at its ghost.
- **Taking one is one press**: the set's tick, or UPDATE (SAVE) with the box
  untouched; a typed box beside an untouched one takes the typed number and
  the ghost.
- **Never logged unless taken** (`TRAIN.counts`, above). The next suggestion
  is built from what he did only (`lastSetsOf`, `vsFor`).
- A set he logged loads as values (his number to correct). After SAVE his
  numbers stay as ghosts, so the same set again is still one press.
- An exercise with a set waiting opens on it, ghosts showing (`openExercise`).
- **Tapping one of last time's sets (in a comment box since 1.0.101) loads it as ghosts** (Tom,
  2026-11-09: "if I click last sessions numbers let them show up as ghosts
  on the left"; `loadDraft(s, true)`): nothing saved, a new set not an
  update, today's setup kept. Each set in the faded line is a button, a
  dotted line under it, 44px caught by `mb-tap`.

## A client's profile waits for the whole store (1.0.105, 2026-12-11)

- Tom on the iPad: lost lift names, redundant names on Jay and Marc, never on the PC. The nightly backup showed 66 of their lifts blanked to "Unnamed lift" (Dec 4 and 5, sets intact) and 120 starters written onto Marc in one second (Dec 9, 87 never used). Cause: on `?client=`, boot seeded (`seedCats`), folded and stood in lifts on `Rec.ready`, which fires on localStorage alone after 2.5 s. Safari's quick half is full, so a client's groups and lifts sit in IndexedDB only, and TRAIN saw a client with none. Reproduced in Chromium with IndexedDB held back 6 s: 121 starters written; none after.
- **On a client, nothing that decides "they have none" runs before `TRAIN.whenWhole`**: `Rec.whole()` ok, then live sync's first answer (the top document's `Cloud`), at most a minute. IndexedDB failing outright means nothing is seeded or folded. The caches are cleared first, since landed rows are announced a frame later. The `Rec.on` fold waits too.
- **`foldNames`**: two live lifts on a client with one name (case and spaces aside) are joined through `mergeExercise`, the one with most sets kept, a non-starter on a tie. "Unnamed lift" is left for COACH's `mendNames`.
- **`pruneSeeds`**: on a client with 10 or more lifts of their own, a `seed-` lift with no set, routine entry, goal, superset or day order, untouched a day, is deleted (a tombstone; + brings it back by name).
- **`seedCatsOld` skips a starter whose NAME the list already has.**
- **Hold to step**: single steps for five repeats, then double, never five (5x every 120 ms was 100 kg a second). The hold ends on any release heard on the window, the button leaving the page, the page hiding, or 60 repeats: a redraw mid-hold took the button away, its release was never heard, and the timer kept stepping and saving the draft (reproduced: 120 to 332.5 after the button was gone).

## Parked

**The wrapper app.** An Android wrapper would let the rest timer ring with the
screen off. It is parked because it introduces a build step, which is a decision
about the whole suite. Keep Screen On covers most of what it would have fixed.

## History

The diary is `HISTORY.md` beside this file: what was built, watched and left
open, including the line this app had in the root brief until 2026-09-22.
(`HISTORY.md: History, moved from the root brief on 2026-09-22`)

## A new lift that reads as one already here (1.0.107, 2026-12-19)

- Tom: "a cleanup of duplicate lifts ... and have it so that it never happens again". Marc had 20 same-lift pairs (Seal Row and DB Seal Row, Lat Raise and DB Lateral Raise...). CREATE NEW EXERCISE's SAVE now asks once when `TRAIN.likeLifts(name)` finds one: the same words after `Muscles.norm` and a few fillers, one extra word that is not a variant (`TRAIN.VARIANT`: incline, front, close...), or the same master-list rule with no different kit. The panel offers Use <lift> (opens it) for up to three; SAVE again makes it anyway. Edits and renames are not asked. Tested on 32 name pairs from his clients' logs: every real pair below asked except Flat DB, DB Hammer, Dip (Chest), Decline Dlyes and Lat Pull; none of Barbell vs Dumbbell Row, Bench vs Incline Bench, Squat vs Front Squat, Barbell vs Dumbbell Curl asked.

## A coach's exercise with no sets or reps (1.0.109, 2026-12-28)

- Tom: "when it's blank, don't show an empty field, just skip over it." A routine row from a coach's program with no target is the name alone: no "previous sets" (`TRAIN.coachRow(key)`, takeProgram's `pex-` keys), no "?" in `planText`. A long target wraps under the name; it used to squeeze the name to "L.".
- **LOG ALL still writes its placeholder set** (0 kg x 0, `plan: 1`) for an exercise with no history, because a day is built from its sets, **but nothing draws it** (`TRAIN.blankSet`): not the day, not TRACK, not the drawer's count. SAVE on that exercise fills it, picked or not, so no empty set is left behind and the button never says UPDATE for it. Any new list of a day's sets must skip `blankSet` too.
- With no set there is no comment box, so on TRACK the coach's line ("Coach · ...") stands under SAVE until the first set, then goes back to the comment box.
- `nr`, FORGE's set range, was dropped by `useForgeProgram` and COACH's `fileOf`, so "3-4 × 8-15" reached a client as "3 × 8-15". Both `PLAN` lists carry it now; a field FORGE adds must go in both.

## A coach's supersets (1.0.118, 2026-12-30)

- A FORGE program carries `ss`, a letter per superset per day, kept on `progex`. The routine shows A1, A2 (`ssLabels`), and logging the day, whole or one lift at a time, makes the `sgroup` row once (`planSupersets`), key `ss-<progday>-<letter>`, `jump: 1` and `resthold: 1`: the rest timer waits for the full round.
- One the client splits is not made again that day (the tombstone), and a lift already in a superset of theirs is left there.

## Supersets are seen and split (1.0.110, 2026-12-28)

- Tom: "I should be able to see if a movement is in a super set, I should be able to disassemble that super set". Until then TRACK and the day drawer said nothing, and the only way apart was an unlabelled bin in the sheet.
- **A lift in a superset says so with who it is with** (`ssLine`): under its name on the day, last on TRACK (after the sets, so nothing goes above WEIGHT or between SAVE and the sets), and as a mark with the superset's name in the drawer. The line opens the SUPERSETS sheet.
- **Split Superset** (all of it) and **Take Out Of Superset** (one lift, only at three or more) are in the lift's menu, TRACK's More and the sheet, each with UNDO. They change the `sgroup` row only, never a set.
- **Read a day's supersets with `TRAIN.liveGroups` or `TRAIN.groupOf`, not `groupsOn`**: `live` is the members still in the day, and fewer than two is not a superset. Removing a lift leaves its id in the row, and SAVE used to jump to it.

## Where he was, and the unit in the label (1.0.112, 2026-12-29)

- Tom: "minimize for a few minutes and we're already losing place and getting wonky when we reopen". A phone drops a minimized page, and the screen, lift, day, loaded set and typed numbers lived in memory only. `TRAIN.placeSave` keeps them on this device as the page goes to the back (`Mobile.placeSet`, never a row), `TRAIN.placeBack` puts them back on an open **within two hours on the same day**, before the first paint, and `placeSettle` puts the scroll back once the rows are in. Later than that, TRAIN opens on today's first waiting set as before. A client's TRAIN takes its place back only with `&place=1`, which COACH adds when it is putting itself back.
- A new piece of TRACK state he would miss goes in `PLACE_KEEP`; a new screen in `PLACE_SCREENS`.
- Tom: "let me tap the weight symbol to change unit". **WEIGHT (kgs) is a button** (`TRAIN.flipUnit`): it writes that lift's `wu` and turns the number on screen into the same weight in the other unit. `TRAIN.exactW` keeps the kilograms behind it, so SAVE on an untouched number stores 20 kg, never 20.003, which would beat his own record.
- Tom: "why belt squat no records". The first-session rule: Belt Squat had one session (13 Dec), and Rack Belt Squat and Dip Station Belt Squat are lifts of their own. The records panel now says so when a lift has one session.
