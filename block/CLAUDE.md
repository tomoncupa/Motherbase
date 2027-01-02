# BLOCK (CLAUDE.md)

Governs `block/` only. The repo-root `CLAUDE.md` and `DOCTRINE.md` still apply
and win any disagreement.

## History, moved from the root brief on 2026-09-22

What was built and watched, newest last. Moved here verbatim so the root brief
stays small enough for per-module sessions.

Working. Publishes today's plan, reads and writes shared ticks. Actively edited in other sessions. Every and Anytime tabs added 2026-09-14 and driven in the browser: 53 of 53 self-test checks, six of them new, and a real add, tick and reload. Owns `rhythm`. What is owed or due, and Anytime habits not yet met this week, also show in an Also today column on the Day (today and past days, never the future) and go into the published plan with `s: null` and a `why`, so the home screen and QUESTS show them. Export has a For someone else tab (2026-09-14): a `motherbase-block-starter` file of the day on screen (Tom names a day after the person he is setting up) with its routines, blocks and weekdays, and any chosen Every and Anytime habits, with no ticks, history, settings or rules. Importing it (also under ⋯) adds to a board with new ids, numbers clashing names, overwrites no weekday, skips a habit whose name is taken, and replaces only an untouched starter board. A day that runs on no weekday takes every empty one when it arrives. 1.0.5, 2026-09-17: the board stops changing under your hands. It used to rebuild and redraw whenever a row moved, which while the app is open is every forty five seconds, guarded only by a quarter of a second either side of a save and by a drag in progress. It now holds the repaint while you are working and takes it the first quiet moment: twenty seconds with no click, key or wheel, nothing open, nothing focused. The sync itself is untouched, so rows still merge the instant they land; only the drawing waits, and a held update re-arms itself rather than being dropped. Also: two rows sharing an `ord` are settled by id, so blocks added at the end of one lane on two devices cannot swap places on a repaint. Self-test 57 of 58, the one failure pre-existing and time-dependent. 1.0.6, the same day, went further on Tom's "BLock never really have to update because I only use it on my pc, once instance at a time" and cut the live subscription, so the board was read once at open and was yours until you opened it again. **1.0.7, the next day, put it back, and 1.0.6 was a mistake worth keeping written down.** Tom: "Block, my local file is syncing supposedly, my web page version isnt getting it." He has at least two copies, the folder on this machine and the one on the web with the sheet between them, so rows arrived, merged and sat in the store while the screen showed the board it read at boot. Nothing said so, which is what makes a working sync look broken. The subscription was the wrong half to cut: what he complained about, "Things get missarranged", was already answered by 1.0.5's quiet rule, and the subscription only ever decides WHETHER the screen catches up while the guards decide when. An arriving row asks `adoptSoon`, not `adoptRows`, so forty rows ask for one quiet moment rather than forty. Watched both ways: a lane written into the store from outside is absent at 12 seconds and on screen by 24; a second one, with the board poked every three seconds for 27, does not move through any of it and lands once the poking stops. 1.0.8, 2026-09-17: the colour menu is a palette. Tom: "Block color menu should be a palette." It was ten rows of colour names, so choosing Amber over Gold meant reading two words and knowing which was which, and a colour is the one thing that cannot be described faster than it can be shown. Ten swatches in a grid, the current one ringed, each name kept in its tooltip. `buildMenu` grew a `pal` item kind, which is the only way a menu built out of text rows could hold one. Self-test 59 of 59. 1.0.9, the same day: an edit survives a refresh made straight after it. Tom: "I want my changes to persist even after I refresh right after making them." Two things stood between the edit and the store. A routine's start time is a field that commits on BLUR, so a time typed and then refreshed had never reached the board at ALL — not a save that lost a race, a value the app was never told about. And `save()` batches for 250ms, which a refresh inside that window took with it. `flushRows` on `pagehide` and on the document going hidden answers both: it asks `UI.commitFocused` for the typed value first, then cancels the timer and writes at once. `touched` guards it, so a device that only ever looked at the starter board still does not write it. Watched: a time typed with the cursor still in the box reached the store on pagehide, and a committed change still inside the 250ms batch did too. Self-test 59 of 59. 1.0.10, the same day: routines go to Google Calendar. Tom: "I think I just want to push the routines and not the individual blocks. Can you write the blocks as details IN the routines?" So ONE event per routine per day, running from its start to where its last block ends, with the blocks listed inside it — a calendar of forty entries a day is one nobody opens, four is a day you can read at a glance. Left out: a routine with no start time (a list with no clock has nowhere to sit), a hidden block, a routine not running that day, and anything before today. 14 days ahead, because a weekday template is the same every week and a year of it would be a year to clean up. The key is date plus routine, so a second push updates rather than duplicates. Rides the sheet link and the same push as the rows, with one switch in BLOCK's own settings, off until asked. Watched: 28 events across two routines and 14 days, an untimed routine left out, a timeless block written with no clock, a routine stretched to its anchored last block, keys stable across calls, and the payload on the real push body with the switch off sending none. **The calendar write itself is NOT watched — it needs his sheet and his Google account. The script half is verified only as far as it can be here: it parses as a whole program and carries the calendar functions.** Self-test 59 of 59.

**1.0.20, 2026-10-01: back to normal sync.** Tom: "Return Block to normal sync behavior since we have live sync even if its a bit buggy now." The twenty seconds of stillness (1.0.5) is gone. A row from another device is on the board about a second after it lands, even straight after a click; watched at 1.3 s. What still holds a repaint is being mid-action: a drag, a menu or popover open, a cursor in a box, an edit not yet saved, rechecked every 1.5 s. Watched: a routine written while a box had focus was held 4 s and drawn within 2 s of the blur. Self-test 59 of 59.

## 1.0.21, 2026-10-02: the kernel stops poking on a served address

Same change as the home screen's 1.0.44, in this copy of the kernel: `wrote` pokes only when `Rec.channel` is false. BLOCK publishes on every redraw, so every redraw made the home screen and every open app re-read the whole store. See `shared/CLAUDE.md`, No re-read on every write.

## 1.0.23, 2026-10-18: Anytime is Habits, with a tick grid and a streak

Tom: "If we wanted to specifically do Habits in BLOCK what can we retool", then "Do A, B, C. Be flexible with different habit frequencies. Since that habit was created." Rules that stand:

- **Frequency** is `times` per `per`: `week` (none is a week, every habit made before this), `fortnight` or `month`. A week follows "week starts on"; a rolling week counts back from today in sevens; a fortnight counts in fourteens from the week the habit began; a month is the calendar month (`rhPeriod`).
- **The grid starts the day the habit began**: `made`, or its first tick if earlier. Nothing writes a `made` onto an old habit (saving a default on open is a root trap); it is worked out on every draw. A column a week, a row a weekday, Monday first when the week rolls. Any day up to today is a click to tick or untick. Scrolled to today, and a redraw keeps where you scrolled.
- **Streak** is periods with the target met. A short period with any tick holds it without adding; one empty period is forgiven; two empty in a row end it. The period still open never breaks it (`rhStreak`).
- **An every-day thing stays a block** (Tom). The block menu's "Track as a habit" adds a habit with `act`, the block's own tick id, so its grid shows the block's history and a tick in either place is one tick. Its count is the days the block runs a week. It is left off the Day's Also column and the published plan, because the block is already there.
- The view id stays `anytime` and the kind stays `anytime`, so nothing stored moved.

## 1.0.25, 2026-11-09: Week, Every and Habits are one Schedule page

Tom: "Weekly and every so often and habit tracked routines just in 1 page". The Schedule tab (`#vWeek`) shows `#sched`, which holds `#week` on top and `#every` and `#anytime` side by side below (`.schpair`, stacked when narrow). Rules that stand:

- The view ids `week`, `every` and `anytime` all mean the Schedule page, so saved views, self-tests and "Tracked on Habits" still land; that link scrolls to Habits.
- `#vEvery` and `#vAny` stay in the page, hidden, so putting the tabs back is one commit. Every's owed-or-due count rides on Schedule (`rhBadge`).
- Only the week strip scrolls sideways when the window is narrower than seven day columns; the page itself never does.

## 1.0.28, 2026-11-16: the Schedule review, picks 1, 2 and 5

Tom picked from the review page (claude.ai/artifact/UPC7MfBNsYeNBvvr6xvTUq). Rules that stand:

- The Every and Habits add boxes draw on `--bg` with `--text-1`. They had no background and drew white under light text.
- A weekday with no day on it is `.day.wempty`: its name and picker, no body. A weekday running a day keeps its column.
- A `{lifeos:1, show}` message opens a spot: `schedule` the Schedule page, `habits` or `every` that section with the cursor in its add box. HOME's EVERY & HABITS uses all of it.
- The self-test's two drag checks ("drag into a routine", "drag between routines") failed with or without this change, so something in 1.0.26 or 1.0.27 broke them. Not looked into.

## 1.0.29, 2026-11-17: review picks 3 and 4

Tom asked for both after all. Rules that stand:

- Habit squares are `--s-4` (16px; the review said 18, which is off the scale). The grid starts at the left under the name, and all seven weekday letters show.
- Everything on the Schedule page reads at `--f-1` or more: one `#sched` rule raises the shared classes (weekbar, day columns, section heads, hints) there only. The Day and Summary views still carry 9 to 11.5px labels.
- No em dashes in the Schedule page's text or tooltips, nor in the Day, Schedule, Summary and + Day tab tips.

## 1.0.30, 2026-11-17: the Flow tab

Tom: "prepare for when we wake up not the best versions of ourselves ... accommodate for our lowest common factor", from his 2020 chart. He picked: its own tab; red boxes pickable; picks written to STATUS; arrow gaps set times; and all six suggestions. Rules that stand:

- **Every rule is `shared/flow.js`** (rows `flow`, `fbox`, `farrow`, `fwalk`; see the root data model). BLOCK draws and edits; HOME's FLOW card and STATUS's widget follow the same file. Change a rule there, never in an app.
- **Plan / Today.** Plan: drag a box (snaps to 24px), click a box or an arrow's chip to change it in the side panel, Arrow to... then click the target, right-click either for its menu, Delete or Backspace removes the picked one with Undo. Today: where he is, every way out as a button, times ahead, the floor, and the paths taken in the last 30 days with each day's STATUS grade letter. Any box can be "I am here now".
- **A pick** writes the step, ticks a green box under the slug of its name (so a box named like a block ticks that block), and writes a STATUS entry "Name (arrow words)" at that minute unless This flow's switch is off (`block.flowEntries` 0). Facts are dated the moment of the pick; the walk is dated the day it began and stays open 20 hours after its last step.
- **Sleep picks an arrow:** an arrow marked short sleep or enough sleep is suggested from that day's STATUS `sleep` reading against the flow's `short` hours (6). Suggested, never taken for him.
- **The floor** (boxes marked Part of the floor): reach every one on a day and BLOCK's streak counts that day (`streak()` asks `Flow.floorMet`). HOME's STREAKS card does not know this yet.
- **No way back:** a red box from which no green box can be reached is flagged on the canvas and in the side panel.
- **Start from your 2020 chart** seeds his chart read off the picture; the floor on Brush teeth and Salt drink is a guess and is his to change.
- The bin and the footer are hidden on Flow (a view change).

## 1.0.31, 2026-11-17: drawn like his 2020 chart

Tom: "I don't like how curvy the layout is. Match super closer the image I gave you, along with the spacing." Rules that stand:

- Boxes are solid blocks in their kind's colour with the words centred; the words take whichever of `--bg` and `--text-1` reads better on that fill in the theme worn (`fInk`, measured).
- Arrows are straight lines with right-angle turns (`fRoute`): straight down; down, across, down to the next row; out the side along the gap between columns, each line in a gap on its own lane, a fan (3 or more out of one box) sharing one; a long way back up and to the left loops round the right of everything. The first route that crosses no other box wins.
- An arrow's words sit beside its line on the canvas colour, no box. In Plan the line itself is picked (a wide invisible stroke), so a wordless arrow carries no marker. `dash` 1 draws a path he might take dashed.
- His proportions: box 144 x 72, columns 192 apart, rows 108 apart, snapping to 12px. "No way back" is the words only, no outline.
- "Start from your 2020 chart" (and "Add your 2020 chart" in the flow menu) is the whole picture now, 39 boxes, read off the image; no fixed times, floor on Brush Teeth and Salt Drink (a guess).

## 1.0.32, 2026-11-18: every box on the Flow chart is one size

Tom: "uniform in design". Each draw sets every box to the tallest box's height, so lines meet every box at the same points.

## 1.0.33, 2026-11-18: words fit the Flow chart's boxes

Every box is 144 x 72 again and its words shrink to fit on whole words (`Flow.fit`, 15px down to 12); only a box that cannot hold them grows, and every box then takes the tallest height.

## 1.0.34, 2026-11-18: the sample day

Tom: "Create a better sample flow chart based off what I gave you initially, but I don't like that we're starting with woke up bad. Start it with asking me how I woke up." The samples live in `shared/flow.js` (`Flow.sample('day' | '2020')`). The empty Flow tab offers Start with the sample day first, then Your 2020 chart as drawn; the flow menu adds either. The sample day: 32 boxes, starting at How did you wake up? (Good: enough sleep, Bad: short sleep), no box with more than three ways out, a way back from every red box, Lights out loops to the next morning.

## Needs from the home screen

The new chapter: `HOME.md`, Needs from BLOCK (2026-11-16), asks STREAKS and EVERY & HABITS to count from `Chapter.from('block')`. HOME 1.0.75 copied `rhPeriod`, `rhPer` and `act` ticking into its EVERY & HABITS card (`rhAnyState`, `rhTickH`). Change both when habit maths changes.

## New chapter (Tom, 2026-11-16; 1.0.26)

"Reset tracking with zero guilt". The rule is `shared/chapter.js`; `chFrom(day)` reads `Chapter.from('block', day)` on every draw, and a `chapter` row landing redraws like any row.
- **Cut from the chapter day:** the Summary's current streak, finished last 14 days, blocks you reliably do and What the record says (`statsFrom`, the later of the chapter day and his own Counting since line, `S.streakFrom`; a chapter later than his line says so beside it); every habit's streak (`rhStreak` `floor`: a period running across the day is the oldest looked at and can add one, never end the run).
- **An Every block** missed before the chapter is due on its first day (`everyState` `floor`), not owed for every week before; done since, its schedule is untouched. The Day's Also column uses the chapter running on the day shown.
- **Kept whole:** every tick, the habit grids, the 14 bars, History, "days recorded" and this period's "x of y" (it keeps every tick in the period, so a chapter never makes it fall).
- **Today is open** (since 1.0.26, any chapter or none): a half-done today neither breaks the streak nor counts in the average or a block's rate.

## 1.0.35, 2026-11-24: offers from off the flow

Tom picked D: words he types off the flow in FLOW three times in 30 days (`Flow.offers`, matched by slug, not already a box's name) show as gold-dashed boxes right of the chart, in Plan and Today: "Typed N times off the flow, after <block>", Add (a Down time box after the block he most often left for it, with an arrow, Undo) and Not this (`block.flowNo[fid]`, written on his press, Undo). Six at most. Today's rail lists an off-flow step as its words, "off the flow".

## 1.0.36, 2026-11-25: open on a date

`?date=YYYY-MM-DD` opens the Day on that date (`OPEN_DATE`, `openDate()`), held until the store lands, since the board adopted at Rec.ready replaces S; moving the date clears it. OUTER HEAVEN's Alice opens it for her Plan in BLOCK window and reads that date's `plan` row back on close. A sync landing (`adoptRows`) now keeps `S.viewDate`: it used to jump the board back to today. Watched in headless Chromium: opens on the date, holds through an adopt, a plain open is today.

## 1.0.38, 2026-11-29: the PLAN tab

Tom: plan tomorrow the night before on one page, not Alice's list at 11am. His sketch: calendar left, plan and not-planned middle, QUESTS and LOG right. Rules that stand:

- **Desk only, nothing scrolls.** The calendar fits wake to lights out (first routine start to last end, stretched to anything timed outside it) into the window: about 56px an hour on 1080 tall. A list that runs out of room ends in "+N more" (`plFit`). Rows are one line, under 44px (desk only).
- **Dates read "Sun 29", never the month.** Past 3pm PLAN opens on tomorrow, before that on today. `?date=` (Alice's Plan in BLOCK) opens PLAN on that date.
- **Moves are for that date only**, as `shift` rows: a routine moved keeps the existing `{start}` keyed by routine id; a block moved or put on the day is keyed `b|<block id>`, `{at}` and `{on: 1}` (`bShift`, `atOf`, `runsOn`). `schedule()`, `pairsFor` and the published plan read them, so Alice and QUESTS see the moved day. An untimed routine dropped on the day gets a dated start. Every move has an Undo.
- **Calendar:** routines are clusters on the left half (one bar: name, start to end, length; a routine splits into pieces where a block sits over 30 minutes from the one before). Click a cluster: its blocks pop out beside it (tick, start, flags, length, + blank block). Drag a cluster to move all its blocks; drag a pop-out row to move one block. Google events are wide boxes behind with their words right of the routines; timed quests sit in the last fifth. Overlaps split into columns per overlapping group only (`plPack`).
- **Main quests** are QUESTS `aim` rows (three). QUESTS keeps no colour on a main quest, so its colour is its linked project's `slot`, else its place (1 to 3). That colour marks its blocks (a quest fed by the block's tick, its ^name in the block's name, or a quest named like the block), its quests and the log lines from them; everything else is grey.
- **Main quest tick:** every daily quest (repeat by the day) has a time or a block named like it that day. The weekly half (planned in the weekly session) is not built and says "Weekly: not yet available"; add it there when that session exists.
- **Not planned yet:** blocks in the day's routines that do not run on that weekday, untimed routines, and quests with no time. Dropping a quest writes its `at` (and `due`, unless it repeats) in QUESTS. Not offered yet: routines the day does not run (their blocks live on another day), Every and Habits.
- **Google Calendar** (read only): `Cloud.calConnect` in `shared/cloud.js` asks Google again with `calendar.readonly` (a new consent screen the first time); the token lasts about an hour on the device, then the button returns. Normal sign-in asks for nothing new. Needs the Google Calendar API enabled on the Firebase project.
- **Log:** the day before the planned date, arrows step. One line: LOG's `day.note`, else BLOCK's "x of y blocks done". Then that day's bullets (open todos left out).
- Tested in headless Chromium with a seeded demo at 1920x1080 and 3840x1080, real mouse: open a routine, drag a block alone, drag a routine, drop a quest, drop an untimed routine; nothing overflowing or scrolling. Not tested: the real Google fetch (needs his account; drawn with fake events), and Tom's own data.

## 1.0.39, 2026-11-30: PLAN from Tom's first use

Tom on his real data: glitches, show what is in the blocks, tab order, movable dividers, every bullet time, tick and reschedule quests, drag them in, resize blocks, more colour, a better Not planned yet. Rules that stand:

- **Tabs read Day, Plan, Flow, Week, Summary.** Week is the old Schedule tab (`#vWeek`); only its label changed.
- **Dividers move.** Three columns and the two stacked panes each side drag; `block.planSplit` `{c: [fractions], m, r}` (px heights of This plan and Quests to do, 0 is the default). Double-click a divider puts it back.
- **Blocks show inside their routine** in their own colour, named with their length where the name fits whole, else not at all (the tooltip has it). A main quest's block keeps its colour, stronger, with a wider stripe. A routine's border and bar take the colour most of its blocks wear. The bar wraps rather than spills.
- **A block's bottom edge drags its length, for that date only**: `shift` `b|<id>` gains `{dur}`, read by `durOf` in `schedule()`, so the Day, Alice and the published plan see it. A timed quest's bottom edge sets its `by`.
- **Quests:** the box ticks (`Journal.tick`, Undo), the time opens a menu (set or clear a time, then QUESTS's own Move to tomorrow, Move to a day, Link, Cancel); right-click any quest opens the same. Rows drag onto the day; a gold line with the time shows where it lands. Colour is the main quest's, else its QUESTS project's.
- **Timed quests take the whole right half** when no Google events are read, and grow to hold their words.
- **Not planned yet** is one list of chips as wide as their words, packed in rows.
- **Log times:** typed, else when ticked, else when written (muted, `Journal.timeText`).
- Tested: headless Chromium on the demo at 1920, real mouse: drop a quest (9:25am), resize a block (3 to 18 min), tick, the menu, both dividers. Review 238/238 Chromium, 254/254 WebKit.

## 1.0.40, 2026-11-30: every edge resizes

Tom: "Yes, resize", to all four offered. Rules that stand:

- **PLAN, a block's top edge:** against the block straight above it (nothing between but the day's buffer), the line they share moves and both lengths change; with room above, its start moves and its end stays. Both write that date's `shift` `b|<id>` (`dur`, and `at` when the start moves or the block was anchored). One Undo for the pair (`plShiftMany`). A block under 15 minutes on either side moves a minute at a time, else 5.
- **PLAN, a routine's edge** (the routine's own bottom border): every block in that piece stretches or shrinks by the same share, anchored starts scaled with it (`plSizeRoutine`).
- **PLAN, a timed quest's top edge** moves its `at` and keeps its end (`by`).
- **Day, the same edges, on the template** (the Day edits the weekday, PLAN edits one date): a block's top edge trades minutes with the block above; an anchored block moves its `at`; the first block in a timed routine moves the routine's start (or that date's moved start). The strip under a routine's blocks (`.lane-size`, shows on hover) scales every block in it. Compact blocks (under 10m) carry no grips, as before.
- **Pane heights** were already one divider per column (1.0.39): This plan / Not planned yet, Quests to do / Log. Nothing added.
- Tested in headless Chromium on the demo at 1920, real mouse: the line between two blocks (7:03 to 7:01), a first block's start (7:00 to 6:55), Undo, a routine 12m to 36m in proportion, a quest 3pm to 2:30pm with its end kept, a Day line (30m/40m to 10m/1h) and a Day routine (1h10 to 1h50). Review 238/238 Chromium. WebKit not run (not installed in the cloud container).

## 1.0.41, 2026-12-01: the Month grid and the Floor

Tom, from a paper habit tracker ("something like this"), picked A: every habit on one month grid in BLOCK. Rules that stand:

- **Month** is a full-width section under Every and Habits on the Schedule page (`#month`, `renderMonth`). A row a Habit (`kind: 'anytime'`, tracked blocks included), a column a day of the calendar month, ‹ › to step months (never past this one; `rhMonthAt`, not saved). A square ticks the same shared `tick` as the Habits grid (`rhToggle`). Before a habit began: nothing; the future: dashed and dead.
- **A miss is a blank square, never a cross** (one miss is forgiven silently). No overall percentage: each row ends "done/days so far", today counted only once ticked.
- **The Floor**: up to `FLOOR_MAX` (5) habits, `floor: 1` on the rhythm row, set from the habit's menu ("Make it Floor" / "Take off the Floor"). Floor rows sit on top behind one hairline; a day's number is underlined in `--good` when every Floor habit begun by then was done (`floorDays`, pure). The footer says "Floor held n of m days". Today counts only once it holds.
- Not the Flow's floor (boxes on a flow, `Flow.floorMet`), which drives BLOCK's own streak. The two are separate on purpose; joining them is Tom's call.
- Tested: headless Chromium at 1600, four seeded habits, a click ticks and lights the day; self-test 64 of 66, the two drag checks failing the same way on main.

## 1.0.42, 2026-12-01: PLAN, midnight to midnight and Main quests

Tom: "start and end at midnight", "softer corners for the blocks, like how they actually appear in BLOCK/Day", "This plan should be Main Quests", "quests related to Main Quests should appear under the relevant ones", overlapping events "sorted by priority for now, most on the left". Rules that stand (they replace the wake-to-lights-out span in 1.0.38):

- **The calendar runs 12am to 12am**, always. Anything past midnight is cut at the bottom edge (`cap` in `plDrawCal`); something starting after midnight is not drawn.
- **Plan blocks are drawn like the Day's**: each its own card, `--radius-md`, the Day's gradient and tinted border, 2px apart. Clusters, quests and Google events take `--radius-md` too. A main quest's block stays stronger with a 4px stripe.
- **Main quests** is the old This plan pane: the planned and open hours in its heading, each main quest with its ✓/✕ (the why is its tooltip), and that day's quests linked to it (`Goals.of`) nested under it as full quest rows (`plQRow`: tick, time menu, drag). Those quests leave Quests to do: a list never shows twice. Out of room, the main quest with most rows gives up its last one to "+N more" (`plFitAims`). The pane is as tall as it needs, up to 62% of the column, until the divider is dragged.
- **Overlaps go left by priority** (`plPack(items, rank)`): inside a group that overlaps, the most important takes the left column, then the earliest. A timed quest ranks by QUESTS's `pri`, a routine piece by its most important block's `pri`, a Google event has none. Nothing that overlaps nothing moves.
- Tested in headless Chromium on the demo at 1920: hours 12am to 12am, nothing past the bottom, P1/P2/none quests left to right, a lone quest full width, 15 linked quests nested with "+2 more", 6px corners. Review 238/238 Chromium desk, 254/254 phone.

## 1.0.43, 2026-12-01: PLAN zoom, squeezed names, sources

Tom: "let me ctrl scroll to zoom in on the day planner", "The check ins and online coaching could display its text, just a bit squeezed", "I want it to show me where events come from, whether BLOCK, Quests, or STATUS". Rules that stand:

- **Ctrl + scroll zooms the calendar**, 1x to 8x (`PL.zoom`, `plZoomWheel`); the minute under the pointer stays under it, and past 1x the calendar body scrolls (the one exception to "nothing scrolls"). Kept for the session (`PL.topM` holds the scroll across redraws), never saved. Drops onto the day read the scroll.
- **A block's name fits before it hides**: whole, else wrapped onto more lines, else squeezed to 90/80/70% of `--f-1`, then without its length, and only then hidden. Words under the routine's bar still hide (the bar covers them).
- **Sources**: each timed quest says QUESTS, STATUS, BLOCK or its other source (`plSrc`, QUESTS's own names and its rule for an unstamped row); a Google event says Google; a routine's bar says BLOCK where that costs the bar no extra line, and its tooltip always says it.

## 1.0.44, 2026-12-02: PLAN wears the Day's look

Tom: "make the whole look of everything in block follow its original, idk why plan mode looks so different". Rules that stand (one CSS block after the Plan styles, "PLAN wears the Day's own parts"):

- **Each pane is a lane card**: the Day lane's border, 11px corner and glass gradient, on the page with gaps between (the dividers still drag; their line shows on hover). Pane headers are named like a routine (display font, sentence case, `--f-2`), with a hairline under them like a lane head.
- **Rows are the bin's chips**: quests, chips, main quests and the log line take the Day's 1px border, 3px colour stripe, 6px corner and panel ground; boxes tick like a block's (16px, 5px corner, tinted by its colour).
- **Inside a PLAN pane `--radius-sm` is `--radius-md`**, so every corner there is the Day's.
- **Routines on the calendar** are small lanes (glass, sentence-case name); their blocks and the pop-out's rows are the Day's block cards with the time in the block's colour.
- **BLOCK's own Add a quest stamps `src: 'block'`**, so it reads BLOCK, not STATUS.
- **The pop-out sits in the calendar's own coordinates**, so a zoomed, scrolled calendar keeps it beside its routine (it opened 1,600px off screen at zoom).

## 1.0.45, 2026-12-02: no drawn drag edges in PLAN

Tom: "Things should definitely not have distinct draggable handles, that's visually confusing I thought they were events". **A PLAN edge is never drawn**: no fill on hover, none while dragging. Only the resize cursor says it is there; the length readout moving is the feedback. A routine's stretch edge is its own bottom border (6px, the bottom 2px inside and 4px under), not a strip below the cluster; a block's own bottom edge keeps the 4px just above it. The Day's `.lane-size` strip is unchanged.

## 1.0.46, 2026-12-19: Your three

PLAN's Quests to do opens with up to three tasks for the day shown, one for each main quest first (`Tasks.three`). **Pick** makes it due that day and marks it (`pick`), which puts it on top of QUESTS's Today. **Swap** offers another and writes nothing. Take off clears the mark and the date. Past days show none.

## 1.0.47, 2026-12-29: no day line in PLAN's Log (undone 2026-12-30, `Day.line` is true)

The Log pane no longer reads `day.note` (`Day.line`, `shared/day.js`). It says how many blocks were done, or nothing.

## 1.0.48, 2026-12-29: events made in PLAN

Tom: "let me create events from plan view". Before this a blank hour did nothing and his own events were not drawn on PLAN at all. Rules that stand:

- **An event is a journal line** (`note`, `kind: 'event'`, `cal: 1`), written by `Journal.add`, so LOG's Calendar, STATUS and HOME show the same row. It carries **no `src`**: HOME's look-back leaves out any line with one. PLAN labels it LOG. It is never written to Google (PLAN reads Google only).
- **Making one:** press a blank hour (an hour long, on the half hour; the quarter when zoomed), drag blank hours for its length (`plBlankPress`), or the + in the calendar's header, which starts with no times. "Dentist 3pm" typed as the name sets the time unless the time boxes were changed.
- **The box** (`plEventBox`) sits on the page beside a dashed draft (`PL.draft`), so a redraw never touches the typing. Enter saves, Escape drops it, a press elsewhere saves words typed and drops an empty box; a press on the calendar does only that.
- **On the day** (`plDrawEvent`): click changes it, dragging moves it, either edge resizes it, right-click has Edit and Delete, all with Undo. An event with no time is a chip in the header beside Google's all-day ones.
- **Lane:** the quests' half, packed with them; with Google events read, the lane of Google's words. A timed event's length counts in the planned hours.
- Tested in headless Chromium on the demo at 1920 with a real mouse, faked Google events included. The real Google fetch was not run.

## 1.0.52, 2026-12-30: the day fits itself to him

Tom: "We should bring back the "not needed" today / can it also detect the time I say i'm up and adjust my day corresponsingly from there? / Can it also detect plans make sure things don't overlap?" The sums are `shared/fit.js`. Rules that stand:

- **Not needed today is on a routine's menu too** (Day and PLAN), as well as each block's. It sets that routine's blocks aside for the date shown. A block set aside takes no time, so what follows moves up; it leaves the published plan, the calendar push and the count. "Put it back" undoes it.
- **Up** is his first journal entry of the day that says so ("Up", "woke up", "starting day"), read by its time in words, else `at`, else when it was written. Not before 3am. If a block was ticked earlier he was up already: within 90 minutes the tick is the time, past that the entry is a nap and nothing moves. The first routine starts then, at most 3 hours early.
- **Gaps absorb lateness**: a later routine keeps its usual time unless the one before it is still running, then it follows on. Never shift everything by the same amount.
- **Plans never move**: events, timed todos with a length, entries written ahead of their time, busy Google events (not free, declined or ours). Blocks go after them, whole. A routine that would wait over 15 minutes inside itself starts after the plan instead.
- **A routine with other people in it never moves**: "Fixed at 7:00pm" on its menu (`lane.fix`), guessed from its name (coaching, class, meeting, church) until set.
- **The template is never written.** `schedule()` times the date shown; `plain(...)` gives the usual times, which exports, rules and compare use. The day's own choice is one `shift` row, key `fit`: `{off: 1}` for usual times, `{up: "HH:MM"}` when he sets it.
- **Quiet**: one chip in the date bar ("Up 6:10am", "Fitted", "Usual times"), no warning. Settings has "Fit the day to me" (`S.fit`, on).
- The published plan carries what it was fitted with (`plan.fit`), so `Fit.plan(day)` re-times it in HOME, QUESTS and STATUS while BLOCK is shut. The native Main Menu cards still show the times as last published.
- Tested in headless Chromium with made-up entries: Up plus an event typed in BULLET moved an open board by itself; no redraws while idle. Self-test 64 of 66, the same two drag checks failing on main. The real Google fetch was not run.

## 1.0.53, 2026-12-30: a block cascades or is fixed

Tom: "let me set whether a block is cascading or if its fixed at that time". Rules that stand:

- **Two lines on a block's menu, one ticked**: "Cascades with the day" and "Fixed at 11:40am" (`holdItems`, on Day and in PLAN's pop-out). A routine's menu has the same two. Fixed is the block's own start time, the ⚓ it always had (`it.at`), so there is one fact, not two; it holds on every day the block runs. The time offered is the usual one, not where today moved it.
- **A fixed block never moves**, even when he is late or a plan sits on it. It used to give way. To everything else it is as busy as a plan, other routines included, and its own routine cascades around it, so on a late day the blocks above it can land after it.
- Tested in headless Chromium: Train fixed and freed with Up at 6:10, kept over a reload and in the published plan.

## 1.0.54, 2026-12-30: the rules are in `shared/block.js`

What the board holds, a date's times, every right-click menu, Every and
Habits, the published plan and the words the Day says are `BlockBook`,
because Main Menu.exe is to draw BLOCK too. This page only draws. A rule
changes there; a look changes here. The page hands it `BlockBook.ui` (draw,
ask, sound, Google's events) and reads its names straight off it. What Week,
Month and Summary say (`weekSay`, `everySay`, `habitsSay`, `gridSay`,
`monthSay`, `sumSay`) and every press on them are there too, and so
are Plan (`planSay`) and Flow (`flSay`, `flLines`, the presses `fl...`), whose
own rules stay in `shared/flow.js`.

The one thing that behaves differently: adding a blank block from a routine's
menu also makes that routine the one the bin adds to.

**The history is one row a date** (`blockday`), not one setting. `block.log`
held 180 days in a single value, past the 64KB live sync carries, so two
devices could never agree on it. `S.log` reads the same as before; only the
day that changed is written (`writeLog`). The old setting is still read for a
date with no row, and `splitLog` moves the rest over once `Rec.whole` says the
store is all there. Wiping the history takes both.

## 1.0.55, 2026-12-31: a routine has a colour

Tom: "assigned colors to the blocks themselves so it's clear when I look at it on a calendar from a macro view". Blocks already had one. Rules that stand:

- **Colour** is on a routine's right-click menu, on the Day and on Plan's calendar: the ten a block picks from, and Same as its blocks. It is `color` on the `lane` row, the same on every day the routine runs. Same as its blocks writes '', never a deleted key.
- **Picking one never touches its blocks' colours.** Not picked, the routine looks as it always did and Plan takes the colour most of its blocks wear (`laneCol`).
- Picked, it colours the routine's head on the Day, its bar in Plan, and a square by its name in the Week, in Main Menu.exe too.
- **The published plan carries it** as `blocks[].lcolor`, picked or worked out. CALENDAR reads that and nothing else of BLOCK's.

## A day picked for one date (1.0.56, 2027-01-01)

Which day a date runs, in order: one picked for it (`shift` row `day`), a
one-off, the weekday's, `block.usual`, the open day. `Fit.runs` (shared/fit.js)
is the same rule for apps without BLOCK; change both together. A pick never
touches ticks or moves, and never changes what other dates run.

## A routine brings its blocks (1.0.58, 2027-01-02)

Tom, on an empty Morning Routine put on A Jay Day: "its showing up unpopulated so whats the damn point". Rules that stand:

- **Blocks are kept per day.** A routine put on a day with none of its own gets a copy from the day that holds the most (`fillLane`), from every way of adding one. A day that has its own keeps them. One left empty offers them by a press (`laneSay().fill`). Never filled by itself on open: two devices would each write it.
- **The routine bin's number is what you get** (`laneCount`): the blocks on this day when it runs it, else what it would bring. Routines empty on every day fold under one line at the end (`shelfSay`).
- **The block bin shows one line per block** (`binOnce`: same group, name and length). The copies stay saved; an edit or a delete reaches all of them.
- **The untouched starter board is never written.** `beforeunload` wrote it on everyone's first close until 1.0.58, newer than their real board. `writeRows` refuses while `showingDemo`; leaving the page goes through `flushRows`.
- Not in Main Menu.exe's own BLOCK yet: the fold and the Bring in button (`desktop/native/Block.cs` reads `S.lanes` itself; ask `shelfSay`). Filling and the single bin lines work there, being in `shared/block.js`.
