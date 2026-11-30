# TOOLS

Named LOADOUT until 2026-11-30 (Tom: "we're renaming this to TOOLS"). The folder,
the app id and the rows keep `loadout`: `tools/` is the repo's helper folder, and
renaming rows would orphan saved work.

Tools for changing a pattern. 214 of them hang on a wall (habit science, CBT,
ACT, schema, DBT, motivational interviewing, mindfulness, positive psychology,
the 93 behaviour change techniques), each a short worksheet with a plain
introduction and the three best tools to use next. You pick the ones that fit,
equip them (Trying), and keep what works. Made 2026-11-24 from the Personal
Design Toolkit (Tom: "integrate this into Motherbase", named LOADOUT, "redesign
it to fall into with MB styling", "keep a seperate standalone EXE", "let the
MB work perfectly with QUEST").

## FUNCTION, in one sentence

**Pick a few tools for one pattern, use them, and see on one screen whether
they are working.**

## Settled (Tom, 2026-11-24)

- **Desktop only**, like ARC, BLOCK and FORGE. Not checked at phone width.
- **Clients get it** (client build), since "the user" is anyone.
- **QUESTS, two-way.** See below.
- **The standalone program stays**: `desktop/Personal Design Toolkit.exe`,
  built from this file. See Standalone.
- My plan, printing, the counter, the timers and the values sort were built
  2026-11-22 in the toolkit (picks 1 to 7) and came across unchanged.

## The rows

| Type | Key | Payload |
|---|---|---|
| `lpick` | the tool id (`h-log`), undated | `{s: pick, try, keep or drop, at, start, aim}` — `start` the day it went Trying; `aim` a QUESTS goal key |
| `lentry` | the entry id, undated | `{tool, at, v, edited, ai}` — one saved worksheet, `v` its answers |
| `lcard` | the card id, undated | a card on My board: `{tool, entry, lane, head, lines, nums, at, eat}` |
| `ltap` | the tap id, undated | `{at}` — one press of "It happened: count it" |

Undated because an entry's day is its `at`, which an edit can change, and a
row's date is part of its id. Drafts, the values sort, and which panels are
open are settings `loadout.*`.

## QUESTS

- A tool marked **Trying or Kept** is a repeating todo, STATUS's `note` shape:
  key `lo-<tool>-<start>`, dated the start day, `src: 'loadout'`, project
  `loadout` (#loadout, the `project` row made once), `lo: {tool}`, `aim` when
  linked. The key is the same on every device; it is looked for, and its
  tombstone, before it is written.
- **Rhythm**: the tool's own (JOURNAL_DAILY, _WEEKLY, _MONTHLY in the plan
  part), else daily. A tool used in the moment (POCKET) gets no todo.
- **Saving a worksheet** ticks the round that is due (`Journal.tick`), once a
  day. **Ticking the todo** in QUESTS or STATUS counts as used in LOADOUT's
  Journal panel, because the finished round carries `lo`.
- **Dropped or put back on the wall**: the open todo is cancelled, never
  deleted.
- **Goals**: under a tool being tried, "Serves goal" lists QUESTS's open
  `aim` rows; the pick carries `aim` and so does its todo. My plan shows
  "tool → goal". The If-then plan has "Put it on the goal", which writes its
  cue and action into that goal's WOOP `if` and `then` by patch, with Undo.

## Standalone

`py -3 desktop/toolkit/build.py` copies this file and the shared files into
`desktop/toolkit/app/` (gitignored) and builds the exe with Go
(`%LOCALAPPDATA%\Programs\Go`, installed 2026-11-23) and go-winres. The exe
opens `loadout/index.html?solo=1`: `SOLO` skips every QUESTS write, the goal
links and the home button. On its first open it moves the old toolkit's
`toolwall.*` localStorage into rows (the one place this file touches
localStorage) and renames the old keys `.moved`. **Rebuild the exe after
every change here.** `desktop/toolkit/page/` is the toolkit's old source,
kept until Tom removes it; nothing reads it.

## Layout (Tom, 2026-11-30: "A and C", "a more minimalist look")

1.0.3 replaced 1.0.2's six views. The app is built around one pattern and
the one next step, not around the 214 tools.

- **Three tabs**, words with a gold underline in the top bar: **My pattern**
  (opens here, always), **Tools** (By stage, the old Path, or All cards, the
  old Wall; search and Filters live only here), **Journal** (Entries or
  Board). My plan and My kit folded into My pattern. Old view names still
  work through `setView` (`wall`, `path`, `entries`, `board`).
- **It happened +1** sits in the top bar on every tab.
- **One pattern at a time** (Tom picked A; one or several was left to the
  recommendation). The setting `loadout.pattern` `{name, since, skip}`,
  written only when he names, renames (the title is an input), starts a new
  pattern (Settings, TOOLS, NEW PATTERN: `since` is now, counts restart,
  saved work stays) or skips watching. No new row type. Unnamed, the name
  is read off the newest entry with a `pattern` field, as before.
- **The road**, five steps worked out on every draw, never stored: Watch it
  (14 days since the first time, or 10 times, or skipped), Find the gap (an
  `l-check` entry since `since` that `gapOf` can read), Pick 1 or 2 (any
  Trying, or a Kept or Dropped since `since`), Try it (the oldest Trying
  started more than 14 days ago), Keep or drop. A later step done marks the
  earlier ones done. `TEST_DAYS` is 14, the two-phase self-test's window
  (1.0.2 said test on day 28 in one place; it is 14 everywhere now).
- **Times it happened** are presses plus Pattern log entries; a press within
  ten minutes of a log entry counts once.
- **One card for now**, the only filled surface on the page: step 1 points
  at the counter and the Pattern log; step 2 is **C, the matchmaker**, the
  capability, opportunity, motivation check as four plain questions, saved
  as an ordinary `l-check` entry; step 3 lists `GAP[gap].tools` with Try it;
  step 4 lists the tools being tried, "Done today" from an entry or a ticked
  QUESTS todo; step 5 shows before and since a week and Keep or Drop.
  "Pick another tool" and "Answer the four questions again" show step 3 or
  2 without moving the road (`force`).
- `GAP` and `gapOf` are top level: the check's worksheet and My pattern read
  the same answer.
- Under the card, only lists that hold something: In my kit, When the urge
  hits, What I have learned, My plans. Printing is three quiet links.
- **The tool panel** has one stage line ("Stage 4 of 6: Act · 15 min once ·
  alone") instead of six tab-like strips. Picked is labelled **Save for
  later** (state `pick` unchanged).
- **The manual and the audit prompt moved to Settings**: HOW IT WORKS (the
  `#howto` template) and PATTERN AUDIT (not in the standalone program).
- Quieter: stage columns have no boxes, the toolbar's toggles are underlined
  rather than filled, Try it is an outline button.

## Look

Block tokens only. Family colours are `--data-1` to `--data-6` by family
order (`famC`), worn as `--c`. Selected things are the accent with
`--accent-fg`; Trying, Kept and Dropped are rings in `--warn`, `--success` and
`--text-muted`, never fills. Printing is black on white on purpose: paper is
not a theme, and that is the only hex in the file.

## Not yet

- Seen in Tom's real window: only in headless Chromium. 1.0.3 was not run
  in WebKit (the cloud session that built it had none).
- The standalone exe has not been rebuilt for 1.0.3 (needs the PC's Go).
- The claude.ai artifact Pattern Toolwall is the old page.
- The icon (a pegboard with two tools) was picked by the build session.
