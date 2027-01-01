# HOME, the home screen (HOME.md)

The history of `index.html` at the root. Not loaded automatically: read it
before touching the home screen.

## History, moved from the root brief on 2026-09-22

What was built and watched, newest last. Moved here verbatim so the root brief
stays small enough for per-module sessions.

Home screen. On the shared foundation as of 2026-08-20: skin tokens, bottom tab bar on a phone, sheets instead of its own modal. Widget grid still drags and resizes with a mouse; a phone gets a REARRANGE mode instead. Since 2026-09-14 the roster's order is the default dock, set by Tom: HOME, BLOCK, STATUS, LOG, QUESTS, TRAIN, CHECK IN, STYLE, then Tom's own apps (ARC, WEALTH, FORM, FOODDÉX, flagged `mine`) behind a thin line with no label and no tooltip. Tom, 2026-09-14: "I don't want a Tom Only... I know who I am." Nothing on screen names the group. The order is kept inside each group and nothing moves across. A saved order lives under the setting `dockOrder`; the older `dock` is ignored, because it was the old default rearranged. Buttons carry icon and name with the number key in the tooltip, and a window from 821 to 1400px wide shows icons only. Also 2026-09-14: the grid packs densely, so a short widget beside a tall one leaves no empty band; WEIGHT draws its line through the actual weigh-ins with no average, and its big number is the latest reading; TODAY and TODO follow STATUS's day rule including QUESTS's `due` (a todo dated for later is not on today, No date is not on today) and tick the way STATUS and QUESTS do, a repeat doing a round (`tickTodo`, `repeatAfter` are copies: change all of them); the tick buttons draw the shared `done` icon with a 44px target. Since 2026-09-15 (1.0.5): cards are `mb-card` and rows `mb-plate` in the block's colour or the widget's app's; every app has a colour slot from the chart ramp, worn by its dock icon, its tile and its widgets; app icons are 20px at a heavier stroke; `shared/icons/<app>.png` is the iPhone home-screen icon, linked by mobile.js. BESIDE (1.0.6, 2026-09-15): up to three measures on one date axis, one strip each on its own scale, picked from the widget's menu: STATUS's fields, the day's training volume, the day's spending, and how much got logged. No verdict. LINKS (2026-09-17): every app's address on the web, in two groups — MINE, the full suite, and CLIENTS, the seven apps a client gets. Tapping a row copies that address and the button beside it opens it. Both lists come off the APPS roster and the `mine` flag, so an app added later is in both without editing it. Tom's own: `DROP_WIDGETS` in tools/build-client.py takes it out of the client copy, and nothing on it says Tom Only, the way the dock's line has no label. TIMER (1.0.13, 2026-09-17): a preset SETS the timer rather than adding to it, because "Clicking 3m Should set it to 3 minutes" and adding meant there was no way to ask for the one thing written on the button. With nothing running one press does it; with a count in progress one press only says what it is about to do and a second inside three quarters of a second carries it out, which is Tom's "make it need a double tap if we want it to override a currently running timer". 1.0.12 stacked on the second press instead, which was Claude's idea and protected nothing. SET reads half minutes: 10, 2.5, 0.5 and 1:30. 1.0.14, 2026-09-17, two Tom reported together. NOTICE went missing from the dock at some window widths: the names came back above 1400px, the row grew past the window, and `overflow-x:auto` with a hidden scrollbar slid the last apps off the right edge with nothing on screen saying so. NOTICE is thirteenth of fourteen, so NOTICE is what vanished. The 821-to-1400 band was the bug, because it had a floor: it is a ceiling now, names under 1700px only, and under 1150px the wordmark, the clock and the words on WIDGET and DATA go too, so everything that is not an app gives way before an app does. `fitNav` stays as the belt and braces and fades the right edge if a future app overflows even the icons; it reads in a zero timeout rather than straight away, because nav is a flex item with its own scroll box and an immediate read is of the layout one class ago, and never on requestAnimationFrame, because a minimised or covered window gets no frames. Watched with nothing cut off at 830, 1000, 1100, 1150, 1300, 1400, 1700, 1800 and 1920. And "Main Menu on phone should only show Phone apps": the roster carries a `phone` flag now, which is hard constraint 10 written down, so the thumb bar is HOME, STATUS, QUESTS, TRAIN, CHECK IN, NOTICE and SPEAK and the desk work is left to the desk. At 375px that is seven buttons of at least 47x54 with no label clipped, against fourteen of 26px before. 1.0.15, the same day, three more Tom reported together. The TODO widget names each task's source, which was asked for in the same breath as "why does pay skool show up twice" and is half the answer to it: two rows reading alike are two apps' idea of one job, and nothing on the row said so. A project name beats the app name where there is one. The TODAY widget's tick moved to the left, where TODO already had it and where a box does not drift with the length of the row above. And LIFE got the three things it was missing: Set age, Set birth year and Set how many years on the card's own menu (not on a year square, which nobody would find), a colour per band picked from the theme's six chart slots, and a legend saying what the bands are FOR — YOUNG, MIDDLE, TOO OLD FOR A LOT, each with its range. Watched at 1400px: the menu, the colour submenu, a colour change landing, and the legend reading back. 1.0.16, the same day: bullets are drawn through `shared/journal.js` like everywhere else. Tom: "All bullet entries should look the same regardless of where." STATUS, LOG and QUESTS all drew one through the shared renderer and the home screen was the odd one out, building its own row out of a plain span, so the same line wore a different face depending on which screen you looked at. TODO, IDEAS and EVENTS now use `bulletRow`, which is `mb-bullet` with the mark in a `.k` and the words in a `.tx` — the same contract, and asking journal.js for either half brings its stylesheet with it. Watched: the mark and the words come out byte for byte identical to what STATUS builds for the same row, and a todo two days old draws the `>` arrow rather than a box, which is the rule STATUS has always followed and the home screen never did.

## 2026-09-23, HOME 1.0.26: the dock and clock vanished on refresh

`fitGrid` picked cards with `.w`, and `Chart.header` draws its date line as `.w` too. With chart widgets holding data, the extra nodes threw during boot, so `go()`, the dock and the clock never ran; clicking MAIN MENU ran `go` again. Cards are now `:scope > .w`. Select cards as direct children of `#grid`, never by class alone.

1.0.29, 2026-09-23: LINKS hands out every address with `?fresh=1`, so the app it opens is fetched new rather than from the phone's copy. Tom: "Update the link widget to always force new copies." `shared/CLAUDE.md`, Fresh copies, has how.

## 2026-09-24, HOME 1.0.31: a fixed grid, and BODY HEATMAP

Tom: "Rather than resize my widgets when I resize my window, I just want more space to work with." One cell is now a fixed size, the setting `lifeos.cell`, captured once from what the stretched board gave at the window open that day (clamped 100-200px wide, 72-140px tall). The window only sets how many columns there are (`COLS`, never fewer than the cards use): wider adds empty columns on the right, a narrower window scrolls sideways instead of moving cards. Everything that said 12 now reads `COLS`. Phone unchanged. (Since 1.0.34 the cell is the constant `CELL` in index.html and `lifeos.cell` is not read; see below.)

BODY HEATMAP ("Widget - Body Training Heatmap"): TRAIN's working sets over 7, 14 or 30 days on a front and back figure, brighter for more sets, with a ranked list. Counted like TRAIN's WEEKLY (warmups out, today's sets once done, `exercise.also` shares). Muscle-group names are read onto the body by `BODY_RULES`; an unreadable group other than cardio is listed as "Not on the body". `setIsWarm` copies `TRAIN.noteWarm`: change both. **Since HOME 1.0.128 (2026-11-17)** the heatmap and its recovery read each lift through `shared/muscles.js` `Muscles.forLift`, as TRAIN's VOLUME view does (`bodyShare`, `BODY_MUS` maps every master muscle onto a body part, the bigger share wins on one part); `BODY_RULES` is now only the fallback for a lift no rule knows.

## 2026-09-25, HOME 1.0.33: FORGE in the roster

FORGE, the program builder (`forge/CLAUDE.md`), is in `APPS` after COACH (built as 1.0.32 on its branch; SHEET took 1.0.32 on main first), flagged `mine`. It sits behind the dock's line with Tom's other apps, and the client build's `DROP_APPS` removes it.

## 2026-09-25, HOME 1.0.34: the widget grid, fixed three ways

Tom: "fix the widget system." Three causes, found by reading the Main Menu program's own store and measuring the same state here.

- **Rows were 140px, not 84.** 1.0.31 took the cell from the window once and saved it as `lifeos.cell`, but counted the tallest card as the whole board when the cards had no spots yet, so rows locked at the 140px cap: TODAY stood 688px tall and the board ran 3,628px in a 939px window. The cell is now a constant, 146 x 84 (what the 12-column board gave on his 1920px PC, and the row any board too tall for the window had). `lifeos.cell` is no longer read, which also ends the first device to open deciding the size for all of them.
- **Opening saved the layout.** `fitGrid` saved whenever it worked out spots or pushed a card down, so a device opened before its synced rows arrived saved the factory layout stamped newer than his real one, and sync carried it to every device. The Main Menu program did exactly that at 12:44pm today. Now the layout is written only when he moves, resizes, adds or removes a card; spots worked out on open, and push-downs from a `fit` card that grew, stay in memory.
- **A layout from another device showed only after a reload.** `reloadLayout` reads the row again on every store change and redraws with it.
- **On a phone every card was 72px tall** with the rest cut off, since 1.0.23: the desk's fixed row height reached the stacked cards. Phone rows are `auto` now.

Watched here at 1920x1000 and 390x844: TODAY 408px, no rewrite on open, a synced layout landing while open, a real title drag and corner resize saving, WEIGHT's chart 96px on the phone. His layout on the hosted copy is the factory one as of today; the folder copy's store in the Main Menu program still holds the one he arranged on 21 Sep.

## 2026-09-25, HOME 1.0.35: a widget for everything, and the desk tools

Tom: "Add all the widgets we could have given our suite and functionality. Add some general widgets as well like timers and stop watches and alarms. Test everything." 23 new, 48 in all. ADD A WIDGET is grouped by the app a widget reads (ACROSS THE SUITE, then the apps in roster order, then DESK).

- QUESTS: UPCOMING (dated todos, 7/14/30 days), PROJECTS (open per #project), BRIEF (the PC's morning brief and its todos; `mine`).
- BLOCK: EVERY & ANYTIME (owed, due and coming up; this week's counts; tickable). `rhAddH`, `rhEveryState`, `rhWeekStartH`, `rhAnyState` copy BLOCK's: change both.
- STATUS: MEASURE (any tracked field charted, picked from the widget's menu), MACROS (P, C, F, kcal against targets), MEALS (today's).
- TRAIN: RECORDS (sets TRAIN itself flagged `pr`, in the range), TRAINING BLOCK (the running `phase`).
- CHECK IN: days since the owner's last check-in (`cval`/`checkin` rows without a `pid|`; photos are not read, they are megabytes).
- LOG: ON THIS DAY (a week, a month, three months and a year ago), RECAP (today, this week, last week).
- Tom's own, dropped from the client build with their app: SPEAK, SESSIONS (`sesh`), BILLS (WEALTH's bill todos), POTS (moves summed as WEALTH's `potBal`), ARC (ARC's todos). `mine: 1` does the same for a widget with no app, via `MINE_BUILD`.
- DESK: STOPWATCH (laps), INTERVALS (work, rest, rounds; presets on the menu; 3-2-1 ticks), ALARMS (a setting, `lifeos.alarms`; rings with a sheet, SNOOZE 5 MIN or STOP, on any device with the home screen open), COUNTDOWN (`lifeos.countdowns`), CALENDAR (month, dots, a day's bullets), WORLD CLOCK (cities on the menu).

**The desk tools keep their count in `TOOLS`, not in the drawing.** A widget is redrawn on every store change, so TIMER used to go back to 00:00 whenever a tick landed from another app or from sync. One ticker (100ms) paints every face and rings what is due. State is memory only: a reload stops a running count. What has rung is memory too, never a setting (the live sync trap). A widget's `presets` is the picker's word for ready-made copies; INTERVALS' own presets are `kinds`, after the first name drew four blank rows in ADD A WIDGET.

Also: the phone tab bar held eight apps once SHEET joined and ran to 460px on a 390px phone, SPEAK off the edge; buttons now share the width and CHECK IN wraps. `.chk`'s touch area counts its border, 40px to 44px, on TODAY too.

Watched here at 1920x1000 and 390x844 with seeded rows in every app: all 48 draw, no widget error; TIMER survived a redraw; stopwatch start, lap, stop by mouse; intervals WORK, REST, done chime; an alarm set through its sheet rang at the minute, snoozed, rang again, stopped; countdown, calendar, world clock and measure menus; every tick box wrote its app's row. Review 129/129 both widths. Not seen on his screens; alarms not tested on the phone, where a sleeping phone will not ring.

## 2026-09-28, HOME 1.0.36: KITCHEN in the roster

KITCHEN, the shelf, the week of meals and targets and gaps (`kitchen/CLAUDE.md`), is in `APPS` after CHECK IN. A client app, so no `mine`, and `phone: 1`, so it joins the phone tab bar: nine buttons there now; measured at 390px, each 41px wide with a 44px hit area, the last ending at 386px, the word KITCHEN about 1px wider than its button.

## 2026-09-30, HOME 1.0.37: a faster open, and a complete backup

Part of the foundation's faster open (`shared/CLAUDE.md`, Faster open).

- **One HEAD per app, when its frame is first made** (`probe(a)` in `frameFor` and `openOver`). Every open used to ask for all fifteen app files; a missing one still says so, closes its frame and goes home.
- **`import.js` is fetched on first use** (`needImport`) from beside `io.js`, so a client copy's stamp comes along.
- **A widget that reads TRAIN's sets draws Loading until they arrive**: the card compares `Rec.missed()` before and after `W.sub` and `W.draw`. Sets are kept out of the open now, and "No working sets" before they land would be a lie.
- **Back up everything is every row, from the store** (`Rec.need()`, then `Rec.export()`, plus `IO.localBits`), the same `motherbase-backup` file the nightly backup writes and any app's Restore merges. It used to copy localStorage key by key, which never held a photo or any row the full fast half had moved to IndexedDB, and would have held no sets at all. The home screen's Restore merges that file; an old `lifeos-backup` still replaces everything, as it always did.

1.0.38, 2026-09-30: MOMENTUM removed outright (Tom picked "A" to "remove it"). It showed how much got logged each day, which read as nothing. Revert a87fd42 to bring it back.

## 2026-09-30, HOME 1.0.39: the dock wears the theme

The desk dock was painted a fixed near-black and the logo glowed a fixed ice blue, so on a light theme the dock was a black bar under dark labels. It now sits on the recessed surface (`--surface-2`) and the glow is the accent at half strength. The open app's NAME, on the desk dock and the phone bar, is the reading colour; its colour stays on the icon, the tint and the ring, because a chart colour is picked to read as a line, not as words (Lego's yellow TRAIN measured 1.04 to 1). Lego and Minecraft 2 carry a dock rule in their own CSS putting it on the page colour, the only ground their words were worked out to read on. Measured in all 18 themes and a light test theme, both docks, every button plain and open: 4.5 to 1 or better.
## 2026-10-01, HOME 1.0.40: the reel's board, and a widget menu that says what each one is

Tom: "set the default main menu widget layout to be like in the video" and "put descriptions and customizations in the widgets menu".

- **Default layout** is the board the hype reel filmed (`captures/home.js` HERO in `private/reel`): TODAY 4x7, BODY HEATMAP 4x7, CLOCK 4x2, MACROS 4x3, WEIGHT 4x3, EVERY & ANYTIME 4x5, RECORDS 4x5. MOMENTUM, 4x4 in the reel, was removed on 2026-09-30, so the bottom right of a fresh board is empty. It reaches only a device whose `lifeos.layout` was never saved, or Reset to the default layout.
- **ADD A WIDGET**: every row carries one line saying what the widget shows (`ABOUT`, keyed by widget id) and whether it is on the board. A widget with choices of its own has a gear beside its row; the gear opens its page (what it shows, its choices as 44px chips, ADD TO THE BOARD), and the choices write a draft copy, so nothing on the board changes until ADD. Pressing the row itself still adds at once, so setting up is never a step in front of adding.
- **Choices are `widgetChoices`**: the range (`days`) and any pick list (`sub`) in the widget's `menu`, the same ones its card menu carries. A menu item that opens a sheet (WEIGHT's cut plan) stays on the card: a sheet opened from this one walks history off the page. Seven widgets have a gear: BODY HEATMAP, WEIGHT, UPCOMING, MEASURE, RECORDS, INTERVALS, WORLD CLOCK.
- The old lede said the layout lives on this device only; it has been a synced setting since 2026-09-17.

Watched in headless Chromium at 1920x1000 and 390x844 by clicking: 46 rows, none without a line; BODY HEATMAP's gear, 30 days, ADD put a 30-day copy on the board; WORLD CLOCK's page lists its cities; All widgets goes back. Not seen on his screens.

## 2026-10-01, HOME 1.0.41: BODY HEATMAP as a buff Vitruvian man

Tom: "Make the bodyheatmap widget more aesthetic, like a buff vitruvian man". The flat-panel figure is now Leonardo's: front and back, each in its circle and square, arms out, with the second pose (arms raised, legs apart) as a faint line behind. Muscles are curved shapes that tile a muscular body (`BODY_SKIN`, `BODY_FRONT`, `BODY_BACK`, left half only, mirrored), with faint fibre lines over them (`BODY_LINES_*`). Same counting, same muscles, same list. The two figures stack in a tall card and sit side by side in a wide one (a container query on `.bh-fig`, desk only; a phone card stacks at its own height). Drawn unseen by hand coordinates the first time, so each round was rendered and looked at before the next. Watched in headless Chromium on the demo at 1920x1000 (figures 319x260 each, stacked) and 390x844 (177x177), a 320x200 box went side by side; review 142/142 in Chromium, WebKit 141/142 with only the known foundation-frame failure. Not seen on his screens.

## 2026-10-01, HOME 1.0.42: redundant widgets removed

Tom: "remove all the redundant widgets, make sure we don't lose any actual function." Every widget was read against every other. Removed, each fully shown by another:

- **PROTEIN and CALORIES**: MACROS shows both against their targets. What they had that MACROS did not, how much is LEFT, MACROS now says on every line ("180g left", or "30g over"). Their percentage ring went with them; the bar shows the same share.
- **ARC**: every row it listed is an open todo TODO lists with the same filter, tagged ARC, tickable there.

`RETIRED` maps a saved board's old card to the one that covers it, in the same spot (PROTEIN and CALORIES to MACROS, ARC to TODO), or drops it when that one is on the board already. In memory only; the board is saved when he next changes it, never on open (the live sync trap).

Kept, because each does something nothing else on the board does: TODO (QUESTS todos with No date, which TODAY never shows, plus each task's source and age), APPS (the only way to the desk apps from a phone, whose bar carries phone apps only), IDEAS and EVENTS (across days, not only today), DAY LOG (every tick, including ones no block or bullet made), SLEEP (nights on target), BILLS (bills not yet due), CLOCK and WORLD CLOCK, TIMER and INTERVALS, THE YEAR and CALENDAR.

Watched in headless Chromium: a saved board of PROTEIN, CALORIES, ARC and TODAY opened as MACROS, TODO and TODAY with the saved row untouched; MACROS read "0g / 180g · 180g left"; ADD A WIDGET lists 43 and none of the three.

## 2026-10-01, HOME 1.0.43: BODY HEATMAP shows recovery, and the figure is a 5'8" man

Tom: "Heatmap should also show recovery. Big muscles - 72 hours, Small Muscles - 24-48 ... based on data from TRAIN", "2nd pose should be double bicep pose", "Figure is too bulky, follow golden ratio where applicable, definitely shoulders. Proportion him as a 5'8 man".

- **Recovery** (`bodyRecovery`): each muscle's clock starts at its last working set in the last three days. A set's time is read off TRAIN's key (`local-<base36 ms>-`); an imported set uses the session's end or start, else 6pm. Big (chest, lats, quads, hams, glutes, lower back) 72h; small 24h at 2 or fewer sets that day up to 48h at 6 or more (Claude's split of his 24-48). Recovering muscles are striped, fainter as they come back; the row shows the hours left with the rest clock and wraps under the name when the row is narrow. The widget redraws every ten minutes.
- **Counting today** now copies `TRAIN.counts` (`setCounts`, change both): a saved set counts unless it is a plan still waiting. It used to need the tick, so today's sets were missing since TRAIN stopped ticking on save.
- **The figure** is 156.2 units tall (1 unit about 1.1 cm), the navel at height / 1.618 where the circle centres, and the shoulder caps 1.618 times the waist across. Leaner arms, thighs and calves; round deltoid caps. Made by remapping the 1.0.41 shapes through landmarks (scratch script, not in the repo) and hand-fixing the shoulders. The second pose is a double biceps: forearms up from the elbows, fists at head height.

Watched in headless Chromium on the demo at 1920x1000 and 390x844: four muscles striped with their hours, a set key decoded to the right time, a small muscle at 2 and 6 sets gave 24h and 48h and was clear after 49h, no row overflowing on the phone. Review 142/142 Chromium, WebKit only the known foundation-frame fail. Not seen on his screens.

## 1.0.44, 2026-10-02: no store re-read on every write

The kernel's `wrote` pokes neighbours only when `Rec.channel` is false (a folder open). On the hosted address the channel already carries the rows, and each poke made home and every app frame re-read the whole store. Change the copy in `block/index.html` with it. `shared/CLAUDE.md`, No re-read on every write, has the numbers.

## 1.0.45, 2026-10-02: SIDE, the board stays beside an app on a very wide window

**Gone since 1.0.55** (Tom, 2026-10-06, "I don't want to look at 2 apps at the same time"). See the 1.0.55 SIDE entry at the end.

Tom, on a super ultrawide (first said 5120x1440; it is **3840x1080**, Tom 2026-10-04): "what kind of smart resizing can we do when switching". Measured first, on the demo at 3440 wide: every app filled the stage and drew a column of 606 (SHEET), 632 (TRAIN), 768 (QUESTS, KITCHEN), 1126 (STATUS) to 1646px (COACH), the rest empty. He picked "the app plus the home board" and "each app uses the width", and said no to three apps at once.

- **The rule.** Below `SIDE_MIN` (2400px of stage) nothing changes. Above it an app with a `fit` in the roster takes the RIGHT part of the stage and the board keeps the left: the board is a fixed grid that grows empty columns to the right (1.0.31), so his cards do not move when an app opens. The app's width is what the board's saved cards do not need (`boardNeed`, their right edge), held between its fit's floor and ceiling: `narrow` 900 to 1280 (TRAIN, CHECK IN, NOTICE, SPEAK, ELEMENT, RECEIPTS), `half` 1600 to 3200 (STATUS, LOG, QUESTS, KITCHEN, WEALTH, COACH, FOODDEX, SHEET). `full` (BLOCK, STYLE, ARC, FORGE, FORM) and anything that would leave the board under `BOARD_MIN` (900) fill the stage as before. Switching apps re-sizes the frame and redraws the board; the board redraws on store changes while it is beside an app, not only on HOME.
- **Where it lives.** `fit` on each roster entry, `sideFor` and `placeSide` beside `go()`, `#stage.side` in the CSS. Every `view === 'home'` that meant "the board is on screen" is `boardOn()` now.
- **Each app's own half** (columns on a wide window) was done in each app, the same day, and is in their briefs.

Watched in headless Chromium on the demo: at 5120x1300 TRAIN got 900px and the board 4220, STATUS, QUESTS and WEALTH 1600 and 3520, ARC the whole 5120; at 3440, TRAIN 900 / 1600 for the half apps; at 1920 no change at all. On the demo the board's need is large because its cards had no saved spots and spread across the wide grid; his own board decides it on his screen. Not seen on his screen.

**His screen is 3840x1080** (Tom, 2026-10-04, after the above was built for 5120x1440). The rule is width-driven, so it holds: re-measured at a 3840x1000 window, TRAIN gets 900 to 1280, the half apps 1600 to 1928 on a 12-column board, ARC all 3840, and the review passed 142/142 there and at 390x844. At a 943px-tall frame of 1928: STATUS Report 1.15 screens, QUESTS Upcoming 1.22, WEALTH 1.46 at most, SHEET 1.32, KITCHEN PLAN 1.82, LOG Month 3.37, COACH 2.70, FOODDEX 1.85. Height, not width, is now what makes him scroll.

## 2026-10-05, HOME 1.0.47: UPCOMING in the default board

Tom said yes to UPCOMING in the corner MOMENTUM left (4x5, so its bottom meets EVERY & ANYTIME and RECORDS). Measured at 1920x1000: the eight cards fill three columns with no hole.

## 2026-10-05, HOME 1.0.49: BODY HEATMAP stands by default, other poses on the menu, a smaller waist

Tom: "make the waist smaller", "Make the default pose standing", "Hide the other poses behind the righ click options".

- **Poses** (`BODY_POSES`): Standing (arms at his sides, the default), Vitruvian (arms out) and Double biceps, picked from the card's right-click or hold menu, Pose; the choice is `cfg.pose` on the layout entry, absent for Standing. The faint second pose is gone. One torso (`BODY_SKIN`, `BODY_FRONT`, `BODY_BACK`, no arms in them) and an arm set per pose drawn over it: `skin` filled, `line` the outline without the edge it shares with the body, and the delts, biceps or triceps and forearms. The arm sets were generated from where the shoulder, elbow, wrist and fingertips sit, so all three carry the same muscles; the generator is a scratch script, not in the repo, so a new pose is drawn by hand or by writing one again.
- **Waist**: 13% narrower at the navel, tapering back to nothing at the ribs and the hips. Shoulders to waist is about 1.85 now, past the golden ratio, at his word.

Watched in headless Chromium on the demo: right-click on the card's title, Pose, Double biceps redrew the card and saved `pose: 'flex'` in the layout; Standing is what a fresh board draws, at 1920x1000 and 390x844 with no row overflowing. Review 142/142 Chromium, WebKit only the known foundation-frame fail. Not seen on his screens.

## 2026-10-05, HOME 1.0.48 to 1.0.52: reel fixes A4, A7, A8

- **A4** (1.0.48, 1.0.50): a phone tab label may use its whole button (1px side padding) and, wider than it, loses its letter spacing and shrinks to three quarters at most; if the theme font still will not fit, every label on the bar is set in the phone's own font (`#tabs.plainfont`). Nine words in a pixel font do not fit 390px at any readable size; 5.7px was tried. `fitTabs` reruns on resize, a font landing and a theme change. TODAY's time column is at least 60px and as wide as its time. CLOCK uses its font's own line height. Every font in STYLE's list plus the eight B7 adds, 26, measured with no text overlapping or spilling at 390px on the Main Menu, STATUS, TRAIN, QUESTS and CHECK IN.
- **A7** (1.0.51): every card carries `data-w`, its widget id.
- **A8** (1.0.52): an empty BODY HEATMAP draws the body in its zero colour with the sentence under it.

## 2026-10-05, HOME 1.0.53: BODY HEATMAP colours by recovery, no circle or square, round shoulders on the double biceps

Tom: "this doesnt show recovery. Red - just hit, Green - ready to go, Brightness - amount of work this week", "remove the circle and square", "fix the front flexing, that's not what the shoulders look like from the front".

- **Colour is recovery** (`bodyColour`): `--danger` at the last set, through `--warn` at half its window, to `--success` when ready, mixed in oklab so the middle is amber, not mud. **Brightness is the sets** in the card's range (`bodyBright`, the old opacity scale). The stripes are gone. Each row carries a dot in its muscle's colour and brightness; a row still recovering keeps its hours.
- **No circle or square.** Each pose has a `box`, its figure plus a margin, as the viewBox, so the figure fills its panel. Standing and Double biceps go side by side once the box is wider than 2/5 and 3/5 of its height (container queries on `.bh-fig`, classes `bh-p-<pose>`); on a phone they always sit side by side and Vitruvian stacks. Standing at 1920: two figures 158x524, against 319x260 squares before.
- **Double biceps front**: the deltoid is a round cap standing above the arm with a dip before the biceps peak (per-pose `delt` and `biceps` in the generator), and the biceps fills its peak.

Watched in headless Chromium at 1920x1000 and WebKit at 390x844 on the demo: computed fills are colours in both (oklab), dots 8px, no row overflowing. Review 142/142 Chromium, WebKit only the known foundation-frame fail. Not seen on his screens.

## 2026-10-05, HOME 1.0.54: LIFE band names (D4)

The three bands are EARLY, MIDDLE and LATE until named on the card's own menu, Name the bands, a setting each (`lifeos.lifeNameYouth`, `lifeNameMid`, `lifeNameOld`; cleared when set back to the default). "TOO OLD FOR A LOT" is gone before clients see it. Watched by right-clicking the card, Name the bands, First band, SET: the legend read GROWING.

## 2026-10-06, HOME 1.0.55: DESK TIME

Tom picked a daily log of time per program, "But also I use to see what time I generally go to bed", then "have it be a main menu widget". DESK TIME (`desktime`, `mine: 1`, under STATUS in ADD A WIDGET) reads STATUS.exe's `screen` and `deskon` rows (status/CLAUDE.md 1.0.62): TODAY (time at the PC), OFF LAST NIGHT, USUAL (the middle of the last 14 nights that have one), then today's top six programs. A night is named by its evening; bedtime (`deskBed`) is the end of the first stretch ending 9pm to noon next day that is followed by 3 hours or more with nobody at the PC, so phone time in bed is not seen. Watched in headless Chromium at 1920 by adding it from the picker over six made-up nights: 2:15, 2:10am, 1:18am over 4 nights, CapCut 1:30, Chrome 0:45; review 142/142. Not on his screens; real nights start once STATUS.exe runs 1.0.62.

## 2026-10-06, HOME 1.0.55 also: SIDE removed, every app fills the stage again

Tom, in Main Menu.exe on his 3840x1080: "I don't want to look at 2 apps at the same time, let's review our 3840*1080 accomodation". SIDE (1.0.45) is deleted: `SIDE_MIN`, `sideFor`, `placeSide`, `boardNeed`, `boardOn`, `#stage.side` and each roster entry's `fit`. `go()` is back to what it was before 1.0.45, the board hidden whenever an app is open. Each app's own wide layout stays. It shipped inside the DESK TIME commit (64b863e), because that session staged the whole file while this edit sat in it; to bring SIDE back, restore those names from 8dd9f5e.

Measured in headless Chromium at 3840x1000 on the demo, every app full width, board hidden: how wide the drawn part is below the top bar, and the widest empty band.
- **Fill the width:** SHEET (98% covered), ELEMENT, WEALTH, COACH, FOODDEX, CHECK IN (centred, 600 to 700px empty each side), BLOCK, STYLE, LOG.
- **A column in the middle, 1300 to 1600px empty each side:** TRAIN (640 wide), RECEIPTS (670), SPEAK (770), NOTICE (1100), STATUS (1180).
- **Left-heavy, 1250 to 1650px empty on the right:** QUESTS (to 2574), KITCHEN (to 2200).
- ARC, FORGE and FORM are canvases; the demo leaves most of them empty, so their numbers say nothing.


## 2026-10-06, HOME 1.0.56: LOCKED IN

Tom: "a widget that shows me how locked in I am. Average training sessions, average number of tracked meals, average calorie deficit/surplus, average steps. No letter grades just math." Four numbers, 7, 14, 30 or 90 days from the widget's menu (7 by default), each with the same stretch before it underneath.

- **The period ends yesterday.** A day still in progress would pull every average down: half a day of food reads as a deficit.
- **Training** is sessions a week: days with one counted working set or more, by TRAIN's rule (`setIsWarm`, `setCounts`).
- **Meals** is meals a day over every day in the period. STATUS logs each food as its own row, so foods logged within 45 minutes of the one before are one meal; a food with no time is one meal.
- **Calories** is each food-logged day's total minus STATUS's maintenance estimate (`status.tdeeState`), or the calorie target, named as such, when there is no estimate. Days with no food are left out, not counted as zero.
- **Steps** is the mean of the days with a steps reading, saying how many.

Watched in the demo at 1600x950: added through ADD A WIDGET, SHOW 30 days through the menu and saved on the card, every number equal to a separate count of the same rows. Not seen with his own rows.

## 2026-10-06, HOME 1.0.57: AVG WEIGHT, and an average line on WEIGHT

Tom: "Create also an average weight widget AND an average weight right click option for regular weight widget."

- **WEIGHT's menu has "7-day average line"**, a tick per widget (`cfg.avg`), off by default because of his 2026-09-14 "actual data than trends". On, a second line in the reading colour runs over the weigh-ins: at each weigh-in, the mean of the readings in the seven days ending that day (`weightAvg7`), and the widget's line adds "7-day avg".
- **AVG WEIGHT**: the mean of every weigh-in in the last 7, 14, 30 or 90 days (today included), the same stretch before it, and the change. From 14 days up, each seven-day week's average and how many weigh-ins made it, newest first; at 7 days that list would only repeat the two numbers.

Watched in the demo at 1600x950: the tick from the menu sheet, saved on the card, the average path drawn; AVG WEIGHT added through ADD A WIDGET at 7 and 30 days, both averages equal to a separate count.

## 2026-10-06, HOME 1.0.58: DELETE EVERYTHING has a way back

DATA's "Delete everything on this device" asks once in the suite's own
dialog (was two native confirm boxes), keeps a copy of every localStorage key
and the store's IndexedDB rows in the `mb-wiped` database, and the open after
offers UNDO for 12 s; DATA shows "Bring back what was deleted" for 7 days
(`mb.wiped.at`), then the copy is dropped on open. No copy kept: it says so
and asks again. It now deletes the `motherbase` IndexedDB too, whose big rows
used to survive a delete. Tested in headless Chromium by clicking DATA, the
option and DELETE EVERYTHING, then UNDO and Bring back.

## 2026-10-07, HOME 1.0.59: board fixes and polish

Tom: "Check for bugs and save issues and redundancies. Polish the widgets." A review drew all 46 widgets in headless Chromium (demo at 1920 and 390 touch, an empty store) and measured and looked at each; a code audit read the file. Pass A, the board-wide part, is 1.0.59:

- **Fit cards are measured again once the font lands** (`document.fonts.ready`, `loadingdone`): MACROS was cut to 2 rows. `defaultLayout()` hands out fresh copies with the reel's spots, so Reset works after a move and 3840 keeps three columns. `seenOrder()` drives REARRANGE arrows and Move up/down. The hover remove button no longer makes a header 16px taller. Phone card menus drop Wider/Narrower/Taller/Shorter; fit cards drop Taller/Shorter and resize by width only.
- **Typing survives a redraw.** `redrawHome()` waits while a box on the board has the caret (STICKY lost words on its own save, and on any store write or resize).
- **Saves:** an emptied board stays empty (`lifeos.layoutEmpty`, since live sync strips an empty list); cards a newer build knows are held in `layoutHeld` and saved back; Bring back only restores a row that is missing or older than its copy; + WIDGET no longer passes its click as a spot.
- **Rows line up:** `.row.mb-bullet` is 44px with the box beside the words; an all-untimed list hides the time column; a TODAY todo wears the journal's square inside its tick button; `.chk` rings are `--dim2`. Sizes under 12px and raw padding are tokens (`--f-1`, `--s-2`, `--s-3`).
- LINKS stops at the window and scrolls; APPS says keys 1 to 9 truthfully; the picker's rows are one width with body-face descriptions and icon buttons; the drag ghost is a real header.
- Dock: a drop on the next app right works; phone Move left/right skips desk apps; an app opened while ELEMENT is over the board hides ELEMENT. Dead: the v1 `lifeos` IndexedDB block and `dueHabits`.

Watched in headless Chromium at 1920, 3840 and 390 touch; review 142/142 Chromium, WebKit only the known smoke-frame fail. Not on his screens.

**Passes B, C and D are not on main.** B (TODAY, TODO, UPCOMING, IDEAS, EVENTS, STREAKS, RHYTHMS, STICKY, RECAP, ON THIS DAY, CALENDAR) was cut off by a usage limit and is parked unfinished and untested on the branch `home-polish-wip`. C (TRAIN, weight, MEASURE, WORK DONE, BESIDE) and D (money, food, desk tools, LIFE, YEAR) never started. Their lists are in `Claude outputs/audit-2026-10-08/home-*.json` (local, not in git). Rule for them: TRAIN totals count warmups (train/CLAUDE.md, 1.0.50), so a home total must too; recovery clocks and records stay on working sets.

## 2026-10-08, HOME 1.0.60: widget polish B and C

Pass B (journal and todos) finished from branch `home-polish-wip`, and pass C (training and body), from the fix lists in `Claude outputs/audit-2026-10-08/home-B-journal.json` and `home-C-body.json`.

- **TODAY counts only what can be ticked.** An entry, event or idea wears its journal mark in the box column and is never "behind" or missed; a todo's typed end (`by`) is its length; PLANNED and LEFT show only with BLOCK blocks; today's plan is read by date (`todayPlan()`), so after midnight it is not yesterday's.
- **A bullet's mark is a button only when it ticks** (`bulletRow(r, day, tick)`); TODO, UPCOMING and CALENDAR todos tick from it, IDEAS, EVENTS and ON THIS DAY marks are plain. IDEAS and EVENTS wrap, newest first, the day at the end.
- `actLabel(id)` names a tick BLOCK never named (DAY LOG, STREAKS); STREAKS leaves out note-todo and note-at- ticks. RECAP reads LOG's weeks (1, 8, 15, 22, 29; a copy of WEEK_STARTS in log/index.html). ON THIS DAY goes back calendar months. STICKY saves on blur, grows on a phone, 16px on touch. BRIEF todos are labelled BRIEF.
- **Training widgets skip planned sets not yet done** (`setCounts`); warmups count, as in TRAIN 1.0.50, except TRAINING BLOCK's "working sets". TRAINING follows TRAIN's exercise order and is 5x5 when added; TRAINING VOLUME is a chart.js bar chart; BODY HEATMAP stacks below 820px.
- WEIGHT's plan is a line under the chart, its unit shows, one weigh-in draws a dot; AVG WEIGHT names its range and the change matches the numbers; MEASURE never offers a done-or-not field and draws scales 1 to 5 and counts from zero; LOCKED IN shows a dash, not 0.0, with no TRAIN; CHECK IN sees photo-only check-ins; WORK DONE counts meals as sittings and leaves today out of food averages.
- Empty states are plain facts (the card title opens the app).

Watched: the widget harness on all 46 widgets at 1920, 390 touch and an empty store, no page errors; a TODAY tick by click and by tap. Review 142/142 Chromium 1280, WebKit 141/142 (the known smoke-frame fail). Not on his screens. A TODO/UPCOMING tick was not pressed (TODO is not on the default board). Not done: pass D (money, food, desk tools), `home-D-desk.json`; subjective items wait for Tom's suggestions list.

## 2026-10-09, HOME 1.0.62: widget polish D

Pass D (money, food, desk tools) from `Claude outputs/audit-2026-10-08/home-D-desk.json`. The commit says 1.0.61: another session shipped its own 1.0.61 (LOCKED IN is CONSISTENCY) minutes before, so the file is 1.0.62.

- **SPEND** is "the last 7 days against the 7 before", in pesos, and leaves out money moved: a spend whose category (its `mark`, else the longest matching `rule`) is in WEALTH's `move` group. A copy of WEALTH's `catOf`/`isMove`; change both. An account is found by key or by name, so one account is one bar; no account reads "No account".
- **No target, no bar** (`meter(..., null)`): POTS and MACROS draw the amount line only. POTS has a header (the total in pots) and capitals like MACROS.
- **MACROS reads STATUS's rule** (`statusTargets`): STATUS's defaults when nothing is set, calories from the switched-on macros in `macros` mode. In `tdee` mode the calories line has no target: the estimate lives only in STATUS (`TD.targetIntake`), and moving it to `shared/` is a foundation job. A meal with no figure for a macro is counted apart ("1 without"), never as 0.
- **MEALS** newest first, a blank figure a dash, the numbers in `--dim`. `clock12` writes 7:25am like the rest of the board (CLOCK too).
- **LIFE**: its settings are the widget menu (`WIDGETS.life.menu`), so a right click or hold anywhere on the card gives one menu; Enter confirms its dialogs; the bands are First, Middle and Last everywhere; this year is drawn in `--txt`; the legend sits on the age's line; no birth year is a 44px box with SET.
- **THE YEAR** fills its card (`.yeargrid`), today in `--txt`, days ahead as outlined slots, each square its date on hover.
- DESK TIME's programs are ruled lines (`.hrow .d`), all six fit. TIMER's STOP shows only while it runs; its dialog title is in capitals. STOPWATCH is no longer a fit card: laps scroll inside a card that keeps its size. INTERVALS shows START after the last round (step ends the run before paint looked). CLOCK turns on the second. ALARMS' days sit on their own line. COUNTDOWN says "Deload today" and "1 day". WORLD CLOCK no longer grows an empty row. Plain-fact empty states throughout.

Left for Tom (suggestions list): fixed-width digits (item 45 of the pass, suggestion 4), 44px desk buttons (suggestion 3). Left as subjective: overdue bills in the warning colour, DESK TIME durations as 4h 13m, its empty words, LIFE/STREAKS count styling.

Watched: the widget harness on the 17 pass D widgets at 1920, 390 touch and an empty store, no page errors, nothing cut; by clicking in headless Chromium, 18 of 18: TIMER STOP hidden, shown, hidden; STOPWATCH 8 laps scroll in a 240px card that stays 240px after a redraw; INTERVALS 1 s, 1 round ends on START; LIFE's card menu, Enter sets 90 years, a year's menu, birth year by Enter; SPEND drops a move-category spend and counts a coffee; MACROS says "1 without". Review 142/142 Chromium 1280, WebKit 141/142 (the known smoke-frame fail). Not on his screens. BILLS with six bills scrolls inside its 3-high card, as built.

## 2026-10-09, HOME 1.0.61 and 1.0.64: CONSISTENCY

LOCKED IN is CONSISTENCY (id still `lockedin`); its header names the stretch, 1 week, 2 weeks, 1 month or 3 months, from the card's Show menu, still ending yesterday. Tom asked why it was ugly and why it ignored the design standards: it drew its own 2x2 grid of label, number and two grey sentences (`li-g`) instead of the board's rows. Redrawn with his five picks: four full-width `.row` plates filling the card, grey plates with a gold strip down the left (`::before`; a plate fills with its `--c`, so `--c` is grey), grey labels, numbers at `--f-7`, one detail line, and the change against the stretch before as a number ("same as before", never a verdict). On a phone the label sits above the number and rows size to content. Watched at 1920 and 390 touch on the demo; review 142/142 Chromium, WebKit 141/142 known.

**1.0.63, same day:** a comment in SPEND named WEALTH's file path, and `tools/build-client.py` fails the build on any `<dropped app>/index.html` or `go('<dropped app>')` in index.html, comments included. Name a Tom-only app in words in index.html, never by its path.

**Needs from the foundation:** STATUS's calorie target from measured TDEE (`TD.targetIntake`, status/index.html) lives only in STATUS, so MACROS shows no calorie target in `tdee` mode. Moving `calTarget` into `shared/` would let the home screen read the same number.

HOME 1.0.65 and 1.0.66 (2026-10-09 to 10-13): CONSISTENCY shows calories and steps as fractions of their STATUS targets (calorie target, else maintenance; the steps field target), training and meals stay averages (Tom: "sessions can be an average over the length of time"). Then his A, B, C: a bar under each fraction, filled to the share of the target and stopping at full; a dot per day under the detail line, lit on a day trained, food logged, at or under the calorie target, or at the step target (a dot per week, brighter for more days, past a month); the number in the accent when it meets its target. "At or under" for calories is Claude's reading for a cut. Watched at 1920, 390 touch and empty; review 142/142 Chromium, WebKit 141/142 known.

## 2026-10-13, HOME 1.0.67: the board does the apps' jobs

Tom's widget picks of 2026-10-06, built with his reason of 2026-10-13: "on pc there is minimal need to open the other apps".

- **App cards** (`app-<id>`, made in a loop after WIDGETS): STATUS, QUESTS, TRAIN, CHECK IN, KITCHEN, WEALTH, NOTICE, SPEAK and ELEMENT, each the app's own page in a frame. BULLET left out (never on the PC, Tom 2026-10-02; the four ADD boxes do its job). **The frames live outside the grid**, in `#cardframes` inside `#home`, because `drawHome` empties `#grid` on every write anywhere and a frame taken out of the page reloads. `placeCards()` (end of `fitGrid`, and during a resize drag) puts each over its card's `.w-body.appslot`; `body.dragging` turns their pointer events off while a card moves. One frame per app; a second card says so. A phone (`NARROW`) draws an OPEN row and hides the frames without unloading them. An app the build lacks has no card, so the client build loses the Tom-only ones by itself.
- **`stayIn(f, a)`**: a frame (card or stage) that leaves its app's folder goes back to it and `go()`es where it was sent: home stays home, another app opens full size. Every app's own home button had loaded a second home screen inside the stage frame (watched in STATUS). A script at the top of `<head>` makes a nested home screen replace itself with about:blank at once when its parent has `stayIn`, so the return takes 0.4 s instead of waiting for the nested board's frames.
- **LOG A MEASURE** (`logfield`), with presets LOG WEIGHT and LOG STEPS: STATUS's `evAdd` copied (once fields replaced, others appended, stored in the field's unit as typed, `Rec.patch`), Enter saves, `UI.amount` reads "8,500". Scale fields get 1 to 5, check fields DONE. Weight and steps fall back to STATUS's SEED if STATUS never opened on the device (`FIELD0`).
- **FOODS**: STATUS's order (most `uses`, then A to Z); one tap is `logMeal` copied (frozen figures, counter in the key, `uses` and `last` by patch), the serving STATUS would open on; UNDO.
- **TICKS**: activities picked on its menu or the picker's chips (`cfg.acts`); a row is one button, `LifeOS.done(..., {src:'home'})`.
- **ADD A TO DO / AN ENTRY / AN EVENT / AN IDEA** (`add-<kind>`): `Journal.add(today, kind, text, {}, 'home')`, the same call STATUS makes; today's lines of that kind under the box, redrawn by the card because the board waits while the caret is in it.

Watched in the Browser pane on the demo at 1600x950 by typing and pressing: weight 80.9 Enter (row replaced, line updated, focus kept, digits never opened an app), UNDO back to 81.4, steps "8,500", Apple logged (meal row, uses 30 to 31), Walk picked and ticked, "Call the gym 3pm" added (at 15:00, in TODAY) and ticked; TRAIN's frame kept a marker through a store write; STATUS's home button in a card and in the stage both came back home; TRAIN sent to QUESTS opened QUESTS. At 390 the cards are OPEN rows with no sideways scroll. Not on his screens.

**After a two-lens code review, same day (1.0.67 still, then 1.0.68):** ELEMENT's over-the-board frame gets `stayIn(f, a, true)` (its Home button closes the overlay instead of leaving it blank for the session); a frame sent to another app WITH an address of its own (COACH's EDIT IN FORGE adds `?p=`) is left where it went, since opening the app the usual way drops the address; FOODS keeps the order it had when the board opened (`WIDGETS.foods.rank`), or a tap re-sorted the list and a second quick tap logged a different food; a weight or any field with decimals uses `UI.field('decimal')`, since iOS's number pad has no point; `body.dragging #cardframes{z-index:0}` so the landing outline shows over a frame. 1.0.68 only reworded a comment that named FORGE's path, which `tools/build-client.py` refuses. Not yet checked against 1.0.69's scaled board: `placeCards` reads real card rects, so it should follow, unwatched.

## 2026-10-16, HOME 1.0.69: the board scales to the window

Tom: "I don't want scrolling when I resize from 3840 to 1920", then "Keep
the same layout, but the widgets show up differently based on size", yes to
a bigger window making widgets bigger, "must still allow blank space", and
scroll down only if absolutely needed. This replaces 2026-09-24's fixed
146 x 84 cell. `fitGrid` now scales the cell (ratio kept) so the cards'
reach (12 columns at least) fits the window's width always and its height
unless the cell would go under half size (`SMIN`); spare room is more empty
cells. Spots never change; a fit card's rows are measured at full width and
capped at 12, so a resize cannot push anything down. `sizeCards` marks each
card `data-sz` s/m/l by its pixels and `sz-xs` under 80px (title hidden
outside REARRANGE); `cutCards` leaves off whole rows a small card cannot
hold. Also fixed: `H` ignored #home's 60px bottom padding, so every board
scrolled by 46px. [TESTED on the demo with his saved layout at 3840 (scale
1.01, as before), 1920 (0.46) and 1280 (0.28): no scroll either way; review
142/142 Chromium, WebKit 141/142 known. NOT on his screens.] Open: TODAY's
STILL TO DO squeezes at medium; his board is wider than 16:9, so the
bottom of a 16:9 window stays empty space.

## 2026-10-16, HOME 1.0.70: a board per screen

Tom, the same day: "Just save 2 positions between the 2 main screen sizes,
I don't like the resizing now it needs to be more intelligent." One set of
cards, two sets of spots: a card's own x, y, w, h are the 1920 board and
`W` holds the wide one's. A window 2880px or wider (`WIDE_AT`, half way
between 1920 and 3840) wears the wide board; narrower windows and the
phone, the 1920 one. In memory the board on screen always has its spots
in x, y, w, h (`toWork`); the other board's ride in `S` and go back on
saving (`toStore`), so drag, resize and add needed no change. `useBoard`
swaps them at the top of `drawHome` when a resize crosses 2880. Adding or
removing a widget, and its settings, are shared by both boards.
His old one board (reaching column 24) becomes the wide board as it is;
the 1920 board starts as the same cards packed into 12 columns in reading
order, first place each fits (`splitOld`), in memory until he changes
either board. The cell is 146 x 84 again on both, never bigger, and it
shrinks only in a window too narrow for its board (1500px: 0.77); no
shrinking to fit the height. A fit card grows to its contents only down
to the window's bottom, never below its own size (LINKS at row 9 had
grown to 12 rows and scrolled the whole board).
[TESTED in headless Chromium on the demo with his saved board: 3840 wide
board unchanged at scale 1; 1920 packed at scale 1, no sideways scroll; a
real title drag at 1920 saved only the 1920 spot, one at 3840 only `W`;
phone stacks the 1920 board; review 142/142. NOT on his screens.] His
wide board itself reaches row 14, so at 3840x1080 it scrolls 219px; the
packed 1920 board scrolls 723px until he arranges it (184 cells of cards
in 120).

## 2026-10-18, HOME 1.0.71: taller cards, and Ctrl+scroll zooms one widget

Tom, asked about fitting any window: "personally will only ever use Main
Menu in half screen or full screen, what I would like more is the widget
expandability. Like today should be infinitely vertically expandable", and
"let me ctrl+scroll while a widget is highlighted to change the zoom or
font size within the widget like in chrome". So no window-size work.
- **No height ceiling.** The corner drag and the menu's Taller stopped at
  12 rows; now a card goes as tall as he drags it and the board scrolls.
- **Ctrl+scroll over a card** steps its body through Chrome's levels (50%
  to 300%, `ZOOMS`), a mouse notch a step, a trackpad once its deltas add
  to 40. CSS `zoom` on `.w-body` only, so the title bar stays its size and
  still drags. The level is `zoom` on the card's layout entry (synced,
  shared by both boards), saved and redrawn 0.7 s after the last step; a
  `.ztag` shows the percentage until then. `sizeCards` divides by it, so a
  card at 200% picks small, medium or large on half its pixels. The card
  menu gains **Zoom back to 100%**. Desk only; an app card's frame is its
  own page and is skipped.
[TESTED in headless Chromium on the demo at 1920x1000 with real Ctrl+wheel
and a real corner drag: two notches up 125% (saved in `lifeos.layout`,
page zoom untouched), one down 110%, TODAY dragged to 24 rows and the
board scrolled to its bottom, the menu reset to 100%, no page errors. NOT
on his screens.]

## 2026-10-18, HOME 1.0.72: every card takes a height, and BODY HEATMAP gets a side view and wider shoulders

Tom: "I need widgets to be vertically scalable as well", and "Body heatmap
should have a side view, widen the clavicles as well".
- **Fit cards take a height.** The 17 cards that size to their contents
  (MACROS, CLOCK, LINKS, CALENDAR...) resized by width only. Now a corner
  drag up or down, or the menu's Taller and Shorter, sets the height and
  the card keeps it (`hs` on the card's spot, so each board has its own),
  down to 1 row, where `sizeCards` leaves only the answer. A drag that only
  moves sideways keeps measuring. **Fit to contents** on the menu gives the
  measuring back. The menu's Taller lost its 12-row ceiling too: 1.0.71
  lifted the drag's and missed it.
- **Side view.** A third figure between front and back, standing, facing
  left, arm hanging (`BODY_SIDE`), the same 156.2-unit man. Shown in every
  pose, since it is there for what only the side shows. Each figure's
  width in a row follows its drawing (`--bw`), so all three are one scale.
- **Wider clavicles.** `bodyWide` moves every point outside the neck out by
  `BODY_CLAV` (3 units, about 3.3 cm a side: shoulders about 35 to 41 cm
  across), all of it at the shoulder, none by the waist (smoothstep 66 to
  104); arms move out whole. The drawings themselves are unchanged.
[TESTED on the demo at 1920x1000 by the real corner handle (pointer
events: the pane was not taking coordinate drags) and the real right-click
menu: MACROS to 6 rows, to 1, Taller, Fit to contents back to 3, saved in
`lifeos.layout`; phone 375 three figures at one scale; no console errors.
NOT on his screens.]

## 2026-10-18, HOME 1.0.73-1.0.74: pick what every card shows, and a removed card no longer rescales the board

Tom: "a widget like work done, I want to be able to right click and pick
which dates and time frames get displayed", "I don't need move up/down
wider or narrower", "Apply this level of granularity and modularity to
everything", and "when I removed an app, everything got rearranged".
- **1.0.73** took Move up, Move down, Wider and Narrower off the card menu,
  alone in its commit. REARRANGE keeps its arrows for the phone.
- **Three levers on every card's menu**, saved on the card: `days` (one
  stretch, now labelled **Time frame**), `periods` (stretches side by side,
  **Time frames**, `cfg.cols`, from `PERIODS`: rolling 7 to 365 days, this
  and last week, this and last month, this year, all time, via
  `periodOf`), and `parts` (**Show**, `cfg.off`, read with `partOn`). Tick
  lists reopen after each tick (`tickList`); the last one on stays.
  `partToggle` is a single "Show ..." tick for a widget with one piece.
  Untouched, every card draws exactly as before (all 54 cards' text
  compared before and after). WORK DONE is the reference: any of PERIODS
  as columns, any row off. Every widget got its choices except STICKY,
  THE YEAR and the app cards; the full list is in the commit's session.
- **Board reach is kept** (`lifeos.boardReach`, per board, written on any
  change he makes, `keepReach`). His wide board reaches column 45 on a
  screen that fits about 24, so the cell shrinks to fit; removing APPS (the
  card furthest right) took the reach to 41 and every card grew 11% and
  moved. Now the board never narrows by itself; a card placed further right
  still widens it.
[TESTED on the demo through real right-click menus at 1920 (helper agent:
every widget, every option, no page errors), and his saved board from the
16 Oct backup at 3840: APPS removed, scale 0.50 before and after, no card
moved. NOT on his screens.]


1.0.75, 2026-10-18: the EVERY & HABITS card reads BLOCK 1.0.23. A habit
counts its own period (a week, two weeks from the week it began, or the
calendar month) and says "n of N this week/fortnight/month"; a habit
tracked from a block ticks the block's own id (`act`), here and in TICKS.
Anytime is called Habits. The copies stay in step with block/index.html.
[TESTED: one habit of each kind and a tracked block seeded, the card drawn
and its tick pressed: counts right, the tick under the block's id.]

## 2026-10-18, HOME 1.0.76: cards tell themselves apart, and Fit board to screen

Tom, on the 3840 board: "There's not a lot of visual distinction", "I
also want to immediately see it's the CONSISTENCY widget", and he picked
all three fixes offered.
- **Every title** carries an icon (the app's, else `WIC` by what the widget
  is about) in the card's colour, a 3px strip of that colour down its left
  edge, and is `--text-1` at `--f-2` instead of dim at `--f-1`. The colour
  is on the icon and strip only: a chart colour is never a word colour.
- **Cards a step lighter**: the material's own gradient on `--surface-2`
  instead of `--surface-1`, home board only.
- These two went out inside the other session's HOME 1.0.75 commit
  (bb59268), which staged the whole file while they were on disk; watched
  working after, no console errors.
- **Fit board to screen** (card menu, shown when the board draws under 95%):
  every spot times the scale, reach reset, one undo. His 16 Oct board at
  3840: 0.50 to 1.0, same arrangement, 1070px tall in a 1080 window. APPS,
  a fit card, came out taller at its narrower width.
- **Animations**: offered (count-up numbers, filling bars, tick ripple,
  gliding cards, a muscle pulse); Tom: "These don't seem useful". None.
- **CONSISTENCY**: three mockups shown (2x2 big numbers; a day grid; rows
  of day bars), no fractions ("just data as clear as possible"). Waiting
  on his pick.

## 2026-10-18, HOME 1.0.77: CONSISTENCY as four big numbers

Tom picked mockup 1 of three: "I don't need to see fraction anymore, just
data as clear as possible". Four tiles two by two (`.lc`): TRAINED (the
sessions in a week, else the average a week), MEALS TRACKED a day,
CALORIES as the gap a day to maintenance (else the target; else the
average eaten), STEPS a day. Each: a quiet label, the number as big as its
tile (`16cqi`/`34cqb`, clamped to `--f-5`..`--f-9`), its unit beside it or
under it when there is no room, and the change against the stretch before
with an up or down icon: green or red for training, meals and steps, plain
for calories, since a smaller deficit is not better or worse on its own.
No fractions, no target bars, no day dots (the Day dots choice is gone);
the parts are the four tiles and the change line. Three tiles: the last
spans both columns.
[TESTED on the demo at 1920 (4x4 card 38px numbers, 6x5 48px, 3x3 24px,
none cut) and 375 (nothing cut, the calories unit drops a line); no
console errors. NOT on his screens.]

## 2026-10-21, HOME 1.0.78: the yes picks 1, 3, 4 and 5 of 2026-10-13

From the picks page Tom answered on 2026-10-13 (pick 2 is a Block token,
in the foundation commit before this one).
- **1, a menu button on every card** (`.wdots`, the `more` icon): 32px
  drawn in the head with a negative margin so no head got taller, 44px
  caught by `mb-tap`, opening `widgetMenu` under itself; right click and
  hold still land on the same list. Hidden while rearranging (the up, down
  and remove buttons are there). On a phone the line beside the title
  wraps under it rather than pushing past the card (RECORDS did, 394 in
  360) and the title stays one line.
- **3, desk buttons 44px tall** (`.tbtn` `min-height:var(--tap)`).
- **4, digits in fixed slots** on the header clock, CLOCK, TIMER,
  STOPWATCH and INTERVALS through `dg()`, which is `UI.digits`.
- **5, HOME is off the phone bar**: eight apps; the logo goes home.
[TESTED on the demo by mouse at 1920 and by touch at 390: 8 of 8 cards
carry the button, no head changed height, no head overflows at 375, 390,
1920 or 3840; the button and right click open the same five items; TIMER
added through + WIDGET shows four 44px buttons; tabs read STATUS to SPEAK,
STATUS tap opens it, the logo tap comes home. NOT on his screens.]

## 2026-10-22, HOME 1.0.79: WEALTH numbers and five more app cards

Tom's 5a and 5b of 2026-10-22, from the open questions of the 2026-10-16
widget handoff ("all that make sense").
- **MONEY IN, MONEY OUT, NET** (3 x 2) and **NEXT BILL** (3 x 3), Tom only
  (`app: 'wealth'`, so the client build drops them). The first three are
  the IN, OUT and NET tiles at the top of WEALTH's MONEY IN and MONEY OUT
  tabs (`netCard`), this month and last month, each a part on the card's
  menu; NEXT BILL is the first bill line of WEALTH's THE NEXT 60 DAYS, its
  amount, name and day, with the two after it as rows. The sums are `WM`,
  just above `WIDGETS`: copies of WEALTH's `num`, `norm`, `acctKey`,
  `catOf`, `isMove`, `rangeSpend`'s total, `rangeIn`, `billDates` and
  `billsOwed`. **Change WEALTH's and `WM` together.** Read only.
- **App cards for LOG, COACH, FOODDÉX, RECEIPTS and SHEET** (each lays out in
  one column when narrow). Left out: BLOCK, ARC, STYLE and FORGE need a full
  window (lanes, a canvas, themes side by side, weeks of days); FORM is two
  videos side by side; BULLET is never opened on the PC; CODEX is not on the
  roster and loads nothing shared.
[TESTED in headless Chromium on the demo at 1920 by pressing + WIDGET and
each row: all nine listed and added; MONEY IN 14,800 / 10,000, MONEY OUT
9,573 / 26,965, NET +5,227 / -16,965 and NEXT BILL Phone plan 999 today,
then Gym membership Nov 1 and Rent Nov 5, each equal to WEALTH's own
`monthIn`, `monthSpend().total` and `billsOwed` read in the same store;
no card body overflows (NEXT BILL went from 2 rows to 3 for that); the
five frames draw their apps (LOG 49 bullets); 390 wide: OPEN rows 336 x 44,
SHEET's opens SHEET, no sideways scroll; review 142/142. NOT on his
screens; NEXT BILL with no bills and the empty states not watched.]

1.0.80, 2026-10-22: a comment in the WEALTH sums named WEALTH's page path, and `tools/build-client.py` refuses any home screen naming a dropped app, so the client build stopped. Reworded. The WEALTH cards themselves already leave the client build through `widgetHere`, since WEALTH is not in its roster.

1.0.81, 2026-10-23: `setCounts` follows TRAIN 1.0.78: a planned set counts once ticked or updated, never by its day passing, so a suggestion left untouched never marks a day trained.

## 2026-10-25, HOME 1.0.82: HALF-LIFE

Tom asked for a widget showing how much of each dose he writes in STATUS is still in his body. **HALF-LIFE** (5 x 6, `app: 'status'`): one strip per tracked dose, the amount now as its big number, the last dose under it, and a curve over 3, 7, 14 or 30 days whose reading shows at the point on hover or tap. Amount = every dose x 0.5^(hours since / half-life), summed. **Nothing tracked is in this file**: each tracker is its own setting row `lifeos.halflife.<id>` = `{name, match, per, unit, half, bare, ord}`, made and changed from the card (+ TRACK A DOSE, the menu's Track a dose, Edit, Show; Remove has Undo). A dose is a STATUS bullet: an entry, an event or a done todo whose text starts with a name of one or two letters (case-sensitive, "A2"), or holds a longer name as a whole word anywhere; the number after it times `per` is the amount, no number counts as `bare` units or is skipped when `bare` is blank. Its time is the typed Start, else when it was written, else noon of its day. The header line keeps its text while hovering, because hiding it resized the chart mid-hover and lost the tag.
[TESTED in headless Chromium at 1920 and 375 by clicking + WIDGET, + TRACK A DOSE, the card menu and the dialogs on a fresh store with made-up doses: amounts match the sum by hand, open todos and "Very tired" not counted, tag at the point, edit, hide, remove and undo work, no text under 12px or past its box. NOT on his screens.]

## 2026-10-25, HOME 1.0.83: TO WEIGH

Tom: "PROTOCOL should also have widgets" (PROTOCOL is ELEMENT, which replaced protocol.html), and picked A. **TO WEIGH** (4 x 4, fit, `app: 'mix'`, Tom only like ELEMENT): each drink or meal from ELEMENT's published plan with its powders in grams and a tick; taken rows stay in place, struck through (Show: Taken today, Details). No sums here: the grams are ELEMENT's (`mix.plan`, which carries each dose's `nut` and `mg` since ELEMENT 1.0.11). The tick writes the `dose` rows as ELEMENT's `tickCard` does, then `mixToStatus`, a copy of ELEMENT's `toStatus`: change both. A plan from before 1.0.11 has no `nut`, so a tick opens ELEMENT instead. ELEMENT doses the elemental mineral (powder grams = mg / the powder's mineral %), not what is absorbed; its zinc and magnesium lines say what gets in.
[TESTED in headless Chromium at 1920 and 375: ELEMENT opened to publish its plan, the card added through + WIDGET, a drink ticked on the card; ELEMENT then showed it taken, and unticking and reticking it in ELEMENT gave the same dose, zinc, magnesium and meal rows as the card's tick. No text under 12px, no sideways scroll. NOT on his screens.]

## 2026-10-27, HOME 1.0.85: HALF-LIFE reads STATUS measures

Tom: "Add creatine and caffeine tracking to this." A tracker may name `field`, a STATUS measure (the dialog's STATUS measure list: amounts only, no done-or-not or 1-to-5). Every reading of it is a dose at its own time, and when the measure reads food (`from`, Caffeine off a meal's `caff`, times the field's `per`) every meal carrying it is a dose too, the rule STATUS's `entries` and `fromFood` follow: change both. Picking a measure fills an empty name, its unit and its own half-life. Written as is optional once a measure is picked.
[TESTED in headless Chromium at 1920 by picking Caffeine and Creatine in the dialog on a fresh store: a typed caffeine reading and a coffee meal both counted, a meal with no caffeine did not, the amount matched the sum by hand, Edit kept the measure. NOT on his screens.]

## 2026-10-27, HOME 1.0.87: HALF-LIFE stores, for creatine

Tom: "Creatine: build a muscle-stores view instead of a half-life." A tracker's Counts as is Half-life or **Store that fills up** (`kind: 'store'`, `cap`). A store is the extra held over the body's own level: each dose adds dose x `STORE_TAKE` (0.6) x (1 - extra / cap), and between doses the extra halves every `half` (21 days by default for a store). It reads as % full, 0 the body's own level and 100 `cap` over it (30 g by default), with "about N g over your own level" under it, following the hovered point. Cap, the drain and 0.6 are guesses from the creatine loading studies (about 120 g in the body, about 150 g full, back to normal in four to six weeks off), and the dialog says so.
[TESTED in headless Chromium at 1920 and 375 on a fresh store, set up through the dialog: five days of 20 g then 5 g a day reads 87% full after the load, 54% ten days after the last dose, matching a separate sum; the tag and the header follow the hovered point. NOT on his screens.]

## 2026-10-27, HOME 1.0.88: a store reads SATURATED

A store now keeps STORE_TAKE (0.5) of each dose until it is full and spills the rest; the 1.0.87 taper never read full on a steady daily dose. At or over STORE_SAT (90%) the strip says "Saturated until <day> with no dose". A reading on hover names the last dose before its own moment, not the latest, on every tracker.
[TESTED in headless Chromium at 1920 and 375, set up through the dialog; WebKit review 210 of 210.]

## 2026-10-29, HOME 1.0.89: HALF-LIFE grows with its trackers

HALF-LIFE is a `fit` card: five trackers in the 6-row default cut the last two off. It grows to its strips as far as the window's bottom and scrolls inside past that, like every fit card.
[TESTED in headless Chromium at 1920 and 375 with five trackers; WebKit review 210 of 210.]

## 2026-10-29, HOME 1.0.90: a word that always counts one amount

HALF-LIFE's Written as takes `word=amount`: that word, anywhere in a line, counts as that amount in the tracker's unit, once a day however many lines say it. A STATUS reading or a line written on a later day than its own (a backfill) counts at its own day's noon, not when it was typed.
[TESTED against the live store in Chrome, in memory, before the tracker was changed.]

## 2026-10-29, HOME 1.0.91: a tracker can skip a line

An entry of `!words` in Written as stops any line holding those words counting for that tracker, for a line that names the word but was not a dose.
[TESTED against the live store in Chrome.]

## 2026-10-29, HOME 1.0.92: a daily aim line

A HALF-LIFE tracker may carry `aim`, an amount a day, and `aimName`. Its strip then shows a line under the header: the average a day over the last AIM_DAYS (28) days, how many of those days had a dose, and Reached or Under against the aim, following the hovered point. Set in the dialog as Daily aim and Aim is for. For an effect studies tie to weeks of a daily amount rather than a level. A strip no longer shrinks below its own words (`flex:1 0 auto`): at phone width the header had pushed the chart out of the card.
[TESTED in headless Chromium at 1920 and 375, set up through the dialog, with `word=amount` and `!words` in the same tracker; five-tracker fit check rerun.]

## 2026-10-30, HOME 1.0.93: doses from BLOCK ticks, and a number written first

A longer word in Written as also reads a number in front of it ("5g Word"); before, only a number after it counted. A tracker may carry `tick`, "Name=amount" (dialog: Ticked in BLOCK): a BLOCK tick of a block whose name starts with Name counts that amount, once a day, and only on a day with no other dose of that tracker, since a tick and a written line are the same dose. Its time is the tick's own stamp.
[TESTED against the live store in Chrome, in memory: the other trackers unchanged.]

## 2026-10-30, HOME 1.0.94: HALF-LIFE asks shared/dose.js

What counts as a dose moved out of `WIDGETS.halflife.doses` into `shared/dose.js`, which STATUS's tiles read too, so the card and a tile can no longer disagree. `list()` is `Dose.trackers()`. A written number is multiplied by the tracker's `per`; a STATUS reading and its food are taken as they are (every tracker naming a measure had `per` 1).
[TESTED: review 210/210 Chromium 390 and 195/195 at 1280, six new `dose:` smoke checks; WebKit could not launch.]


## 2026-11-03, HOME 1.0.95: DAY PLAN

Tom: "a big widget that just shows my score for the day as it is, then under the letter I can schedule what time I do the walking chunks, training, eating, and bed time." He picked the Main Menu board, usual times every day starts with and that can be moved for today only, and each time a journal event. **DAY PLAN** (4 x 6, `app: 'status'`): today's letter big in a ring of its rank colour, its word and percentage under it, the same letter STATUS's Today shows because both ask `shared/grade.js`; a tap opens STATUS. Under it WALKS, TRAINING, MEALS and BED, each time a button, + adds one (BED holds one). A time's dialog: the time, Every day (on for the first of its kind), REMOVE, SAVE; every change has Undo. The header says the next time ("next: walk at 12:15pm").
- **Usual times** are one setting, `lifeos.dayplan` = [{id, kind, at}], written only when he saves with Every day on.
- **A day's times are `note` events**, key `plan-<day>-<id>` (a today-only one `plan-<day>-x...`), `src: 'plan'`, `plan` the kind, text Walk, Train, Eat or Bed. The widget reads these rows, so moving one in STATUS's journal moves it here. A bed time before 5am is dated the next day.
- **Usual times reach a day by `seed`**, on draw once the store is in: a `Rec.merge` stamped at that day's midnight, so any real edit or removal, from any device, beats it, and two devices make the same row. Only today is seeded, so a day the board was never opened gets no events.
[TESTED: Chrome on the demo at 3840 wide: added from + WIDGET, letter E matching STATUS; add usual, add today-only, a 1am bed dated the next day, tomorrow seeded with no second copy, moved for today only with the usual time kept, REMOVE and Undo, the times in `Journal.notes`. Phone width only through the review run.]

## 2026-11-04, HOME 1.0.96: LOG WEEK

Tom: "a LOG widget that just shows day summary for the last 7 days and the week". A card (`logweek`) that only reads: each of the last seven days' summary (`day.note`, LOG's summary column), newest first, and above them every LOG week those days touch (`recap` keyed `week`, dated on the week's first day; LOG's weeks run 1, 8, 15, 22, 29 of the month, so seven days can touch two). An empty one says Not written. Pressing it opens LOG. It does not open LOG on the pressed day: LOG takes `{logDay}` only from its own side pane, and a LOG session would have to add that.

[TESTED] Demo in Chrome: both weeks, a long summary wrapping, Today in gold, a real press opening LOG. Not seen with his real rows or on the phone.

## 2026-11-04, HOME 1.0.97: LOG WEEK opens LOG on the day

Tom said yes to it. A day or week pressed on LOG WEEK goes through `goTo(['log', d])`, which LOG 1.0.26 now answers: it moves there and outlines the day until his next touch. [TESTED] demo in Chrome, a real press.

## 2026-11-04, HOME 1.0.98: DAY PLAN asks for step blocks and passive steps

Tom: "it should also ask me how many blocks im planning to do my steps in, as well as a 'Passive steps throughout the day'". He picked splitting the rest. A STEPS line on DAY PLAN shows BLOCKS and PASSIVE; either opens STEP PLAN, saved as `lifeos.steplan` {blocks, passive}, the same every day. Each walk still to come shows its share of the steps left to S (`Grade.stepPlan`); blocks with no time yet show as + chips carrying the share. [TESTED] demo in Chrome: 3 blocks, 3,000 passive, one walk timed, 3,600 a walk. Not seen with his real rows.

## 2026-11-04, HOME 1.0.99: Plan the day

Tom: "an event that asks me to plan and prompt my day. It should ask me if block has the day scheduled or if anything is happening today out of the ordinary. It should ask you to finalize how my day is going." He picked a daily todo that launches its own sequence, for today or tomorrow, finished by the CLAUDE panel, which may set DAY PLAN times, the day's todos and the step blocks.

- `PLANDAY.seed` (run from `drawHome`) makes today's todo, `planday-<day>`, "Plan the day", linked `mb:home/planday`, by a merge stamped at the day's midnight, so two devices make one row. An untouched one from the seven days before is deleted, so a skipped day does not follow him.
- Pressing its words (TODAY, STATUS, QUESTS, LOG) opens three steps: which day (TOMORROW is the default after 6pm), what BLOCK's published `plan` has on it (YES, NOT QUITE, OPEN BLOCK; only NEXT when BLOCK has nothing there), and anything out of the ordinary. FINALIZE puts tomorrow's usual DAY PLAN times on (stamped now) so Claude moves them rather than adding beside them, sends the words to `MBClaude.ask`, and ticks today's todo. With no panel (phone, Chrome) the words are copied for Claude chat, or shown to copy.
- From an app on its own, the link is `index.html?show=planday`. `mb:home` is a spot in `shared/ui.js` for this.

[TESTED] demo in Chrome: the todo on TODAY pressed by mouse, all three steps, the words handed over, the todo ticked, the `?show=planday` address. Claude's `plan` and `steps` writes and their Undo through claude.js with a stand-in window. NOT tested in Main Menu.exe with the real panel and claude.exe.

## 2026-11-05, HOME 1.0.100: + WIDGET opens again, and Plan the day is optional

LOG WEEK (1.0.96) named a helper `days`, which every widget uses for its SHOW range, so ADD A WIDGET and LOG WEEK's own card menu threw on `W.days.map` and never opened. It is `week` now. Never give a widget a property named after a shared one (`days`, `menu`, `parts`, `periods`).

Tom: clients too, "but make sure its optional". `lifeos.planday` is `off` once switched off, from "Stop adding this todo every day" in the first window or DAY PLAN's menu, and absent until then. Off deletes today's undone todo; on brings it back. The first window is 500 wide: at 400 CANCEL hung off its left edge.

## 2026-11-05, HOME 1.0.101: the widget glitch cannot come back

Tom: "make sure that gitch doesnt happen again". `WIDGET_SHAPE` beside `widgetMenu` lists every name the board reads off a widget and the shape it must be; `widgetFaults()` checks all of them, and `_review.html` fails the home screen on any fault and presses + WIDGET to count its rows (`reviewBoard`). Proved by planting the old `days` helper: the review failed, naming it. The board also stopped trusting a widget: `days` is only read when it is a list, a menu that throws gives no items (`menuOf`), and a widget whose row throws is left off ADD A WIDGET instead of taking the list with it. A new name the board reads goes in `WIDGET_SHAPE`.

## 2026-11-09, HOME 1.0.102: WORK DONE has a smallest size, and ADD A WIDGET has a search box

Tom sent WORK DONE at 4 columns by 6 rows: "the smallest the widget can functionally be". A widget may now carry `min: {w, h}` in columns and rows; `minSize(t)` is the one floor every resize path reads (the corner drag, Taller and Shorter, a widget dropped into an empty patch), and `fitGrid` draws a card saved smaller than its minimum at the minimum. WORK DONE's is 4 by 6 and its factory size is 6 by 6. `min` is in `WIDGET_SHAPE`.

Tom: "I also want a search function when I add a new widget". A box at the top of ADD A WIDGET, focused on open with a mouse and left down on a phone. Every word must match. Names (and groups and ready-made versions) win: "work" gave every app card at first, because their lines say they work inside the card, so the one-line descriptions are searched only when no name matches. LAYOUT is hidden while searching.

## 2026-11-09, HOME 1.0.104: TO WEIGH is ELEMENT DOSES, and ELEMENT runs unseen beside the board

**Since 1.0.174 (2026-12-30) there is no hidden frame, `mixFeed` or `mixToStatus`: the plan is `Cards.drinks()`, from `shared/element.js`.** What follows is how it was.

Tom: "It should tell me what my default AM doses are, then I can either edit the number, but I check box it to confirm I did that. Then the night intake is more flexible." The card had said "No plan today" since 25 Oct: ELEMENT wrote `mix.plan` only when opened. `mixFeed()` now loads `mix/index.html` once, in a hidden frame outside the grid, on the top page only, from the cards that read the plan (ELEMENT DOSES and DRINKS); ELEMENT redraws on every store write, so food logged anywhere moves the doses within seconds, and a plan left from yesterday is redrawn at most once a minute. The card (key still `toweigh`, his board keeps it) lists AM (every drink but the night one) then NIGHT, one line per powder with its grams in a box and a tick. A tick writes the `dose` row with the grams in the box and their mg at the plan's own strength, then `mixToStatus`. Typed grams not yet ticked are kept in memory for the day; on a ticked line they rewrite the row. Watched in the demo: pitcher 1 potassium edited to 2.000 g and ticked wrote 725 mg to the dose row and STATUS, and the 0.75 g came off pitcher 2 and the night drink; 200 g of beef liver logged moved the with-food zinc and magnesium; untick put every number back. ELEMENT's own rule shares a change across every dose not yet taken, AM included, so an untaken AM dose can move too.

## 2026-11-09, HOME 1.0.105: Plan the day is Tom only for now

Tom: "Make the plan the day task me only for now". `PLANDAY.on()` is false in a build with no `mine` app (`MINE_BUILD`), so the client copy never adds the todo, `seed` takes back today's untouched one it already added, and DAY PLAN's menu loses its switch there. `lifeos.planday` is untouched, so turning it back on for clients is taking `MINE_BUILD &&` out of `on`.

## 2026-11-09, HOME 1.0.107: an empty patch offers one standard block

Tom, of a dashed box covering a whole empty patch: "Why is this 1 giant widget? The underlying grid should be standard sized nodes and blocks". The hover hint (`#gaphint`) was the whole patch `gapAt` found. `watchGaps` now shows one 4 by 3 block, stepped in blocks from the patch's corner and smaller only where the patch is; the last step in a patch that is not a multiple of 3 rows overlaps the one before rather than shrinking. A click hands `widgetPicker` that block's corner and `room` (the patch right and down of it), and the widget keeps its own size cut to that room, so nothing below is pushed. [TESTED] demo in Chrome at 1889 wide: an 8 by 7 gap gave only 4 by 3 hints; DAY LOG added from the lower right one landed at 5,4, 4 by 3, RECORDS below unmoved. Not seen on his board.

## 2026-11-09, HOME 1.0.108: blocks never overlap

Tom chose 11 rows over shorter rows ("A"): his screen is 12 columns at 1920, 24 at 3840, 11 rows at about 1000px tall (worked out, not measured on his window). A patch's leftover edge is now a smaller block on the same lattice instead of a full block overlapping the one before, so a full-height patch reads as three 4 by 3 blocks and a 4 by 2 strip. [TESTED] demo in Chrome: an 8 by 7 gap gave 4 by 3 at rows 1 and 4 and a 4 by 1 strip at row 7; review 197/197.

## 2026-11-09, HOME 1.0.109: CONSISTENCY counts meals not logged

Tom: "Tracking number of tracked Vs untracked meals might help". He picked a count on STATUS's Food tab and this tile to show it. `sums` adds `unmeals`, every day row's count in the stretch (a day flagged not fully tracked before the count existed is 1). MEALS TRACKED reads "3.7 of 4.0 a day", then "93% tracked" with the change in that share against the stretch before. [TESTED] demo in headless Chromium, 2 meals not logged yesterday: 26 tracked, 2 not, "3.7 of 4.0 a day 93% tracked, down 7"; review 212/212 at 390. Not seen on his board.

## 2026-11-10, HOME 1.0.110: LIFE fills its card

Tom: "Give me dynamic resizing". The year squares were 20 columns always, so a short card scrolled. A ResizeObserver on the box under the age picks the column count that draws the squares biggest with every year showing (`fitYears`). Phone keeps 20 columns. [TESTED] Chrome, six card sizes, every year inside; WebKit 212/212.

## 2026-11-11, HOME 1.0.111: LOG WEEK is typed into

Tom: "Yes, make it editable". Each summary on LOG WEEK, a day's (`day.note`) and a week's (`recap` keyed `week`), is a box on the card. It saves the way LOG's summary dialog does (trimmed, merged into the row, the row deleted when empty), half a second after the last key and on leaving the box; Enter saves and leaves, Shift+Enter is a new line. The box grows with the text. The day or week name is the button that opens LOG there. [TESTED] demo in Chrome at 1918 wide, real clicks and keys: today and a two-line week saved and shown, a week cleared to no row, LOG's store reading the same row, the name opening LOG; review 212/212 in WebKit at 390.

## 2026-11-16, HOME 1.0.114: THIS WEEK

Tom, from Superfocus, "integrate this into quests and Motherbase", for people
with no Todoist, and he picked a home card. THIS WEEK (`thisweek`, 4 by 5)
lists every open QUESTS goal: its words (never cut), this week's call as a
button with its colour on a dot (tap: That's right, another call, Clear my
call, written by `Goals.mark`), the last 6 weeks' done counts with the number
in each box, "Day X of Y", and one fix: the next task this week, Put on today
(`Goals.toToday`, with Undo) or Add a task (opens QUESTS Goals). PLAN THE WEEK
opens QUESTS's week draft (`goTo(['quest', 'week'])`). No goals: "No goals"
and SET A GOAL. Every rule is `shared/goals.js`, the one QUESTS reads. Tested
in headless Chromium at 1600 and 390 by clicking; review 197 of 197.

## 2026-11-16, HOME 1.0.112: the size is his, the contents fit it

Tom: "I don't want the size of the widget to change. I want the contents and the data display to change and to adjust the magnification ... I don't want limits to widget size, and I don't want, as much as possible, intra widget scrolling." Rules since:
- A card is only ever the size he set. Fit cards no longer grow to their contents; Fit to contents is a one-press item on every card's menu (`needRows`), measured once.
- No size limits: `minSize` is 1 by 1; a widget's `min` stays on it, unread.
- Nothing scrolls inside a card on the desk (`overflow:hidden`); `cutCards` leaves off what does not fit at every size, not only small.
- Shift+wheel zooms like Ctrl+wheel (deltaX counts: Windows turns Shift+wheel sideways); zoom runs 25% to 300%. Zoomed out, more rows fit.
- Not done: a chart still shows a fixed number of days when zoomed out. Each chart widget would need its own "more days when there is room".
[TESTED] demo in Chrome: no card spills, RECORDS shows 21, 24, 27 items at 100, 90, 80%; 1 by 1 allowed; WebKit 212/212.

## 2026-11-16, HOME 1.0.113: half cells, and a board for smaller screens

Tom: "a universal building block to build our widget system on", for iPads and other screen sizes.
- The unit is half a cell (`U = 2`): a unit is (146 - gap) / 2 wide and 42 tall, so two units and the gap are one old cell and every card kept its pixel size. Spots, sizes, `boardReach2`, BLOCK's 4 by 3 patch and a new widget's `W.w`/`W.h` (and a preset's `w`/`h`) all count in units; widget definitions stay in old cells and are multiplied by `U` when added.
- The board saves as `lifeos.layout2`. The old `lifeos.layout` is converted once in memory (`readLayout`, `toHalf`, after `splitOld`) and never written, so a device still on old code keeps its old board instead of drawing cards twice the size. A board emptied on purpose (`layoutEmpty`) never falls back to the old one.
- Three boards: std (the card's own x, y, w, h), `W` for a window 2880px or wider, and `T` for one under 1440px (`TAB_BELOW`: an iPad on its side, a laptop, a half-snapped window). A board with no spot for a card gives it its 1920 width shared evenly across the row (`shareRow`) and lets the grid place it. A phone still stacks the std order.
- The fewest columns a board draws is what fits the window at full size (was a flat 12 cells).
[TESTED] Chrome at 1918: eight cards, same pixel sizes as 1.0.112; an old saved board converted (3 by 2 at 1,1 to 6 by 4; `W` 13,2 to 25,3), a half step 541px, old row untouched; at 1164: `tab`, 14 units, two cards a row, no sideways scroll. WebKit 212/212 on a clean checkout. [UNTESTED] the 3840 board, a real iPad.

## 2026-11-16, HOME 1.0.115: zoomed out, WEIGHT shows more days

Tom: "So if it gets too big, let it show less clusters of data. If it gets too small, let it show more." The days picked on a WEIGHT card are what it shows at 100%; the card's zoom divides them (`zoomDays`): 30 days at 50% is 60, at 25% is 120, at 200% is 15, never under 7, "all of it" unchanged, no zoom on a phone. The title names the stretch shown (`zoomDaysName`: "WEIGHT · 60 DAYS"). This is the pattern for every chart card with a days pick: read `zoomDays(cfg, cfg.days)` wherever it read `cfg.days`, and name it with `zoomDaysName`.
[TESTED] demo in headless Chromium at 1918: 30-day card at 100/50/25/200% drew 30/60/120/15 days with axis dates to match, card 620 by 240 at every zoom, nothing spilling; three real Shift+wheel notches took a 90-day card to 75% and 120 days, Ctrl+wheel back to 90. [UNTESTED] his board.

## 2026-11-16, in HOME 1.0.117: SLEEP and measure cards follow the zoom too

The STATUS measure card (`measure`) and SLEEP read `zoomDays` like WEIGHT: 30 days of MOOD at 50% is 60, at 25% 120, at 200% 15; 7 nights of sleep at 50% is 14, at 25% 28, never under 7. The measure card's title names the stretch (`zoomDaysName`). These lines went out inside 6726841 (another session's GOALS commit, HOME 1.0.117), which staged the whole file while this change was uncommitted. Left as is, never rewrite a pushed commit. Zoomed to 200%, a card counts as small and hides its side note: that is 1.0.112's size rule, not this. Still fixed: TRAIN volume, HALF-LIFE, AVG WEIGHT (an average, so zoom would change its meaning; ask first).
[TESTED] demo in headless Chromium at 1918: MOOD 30/60/120/15 days and SLEEP 7/14/28/7 nights at 100/50/25/200%, axis dates to match, card sizes unchanged, nothing spilling; WebKit 212/212 on clean 7901556. [UNTESTED] his board.

1.0.116 and 1.0.117, the same day: THIS WEEK shows a goal fed by data
(`aim.src`) with its line ("2 of 3 sessions this week", "Now 83, aim 80 by
Dec 16. On pace: 81.5") and readings in the weeks' boxes. In Main Menu.exe
(`window.MBClaude`) it adds PLAN WITH CLAUDE, which sends each goal, its call,
its line and its next task to the CLAUDE panel as "Plan my week".

## 2026-11-16, HOME 1.0.118: zoomed in, a card keeps its title and answer

Tom asked for a sweep of what card zoom could have broken. Found: the size class (`data-sz`) is read in the card's zoom, so a card zoomed to 200% counted as small and its title bar lost the answer line, and at 300% a short card counted as too short for a title (`sz-xs`) and lost the title, its menu button and the bar that drags it. The title bar is never zoomed, so it now goes by the card's real size: `data-hs` (s or l, same thresholds) carries the header rules, and `sz-xs` reads the real height. The body's rules keep `data-sz` in the zoom. Rules since:
- A rule that styles `.w-head` keys on `data-hs`; one that styles what is inside `.w-body` keys on `data-sz`.
- A chart card with a days pick reads `zoomDays(cfg, cfg.days)` wherever it read `cfg.days`, and names the stretch with `zoomDaysName`. WEIGHT, the measure card and SLEEP do. A list card (RECORDS, UPCOMING) does not: zoomed out it already shows more rows.
Swept and fine: the drag ghost and the + WIDGET picker titles, the phone (no zoom, picked days shown, no sideways scroll), redraw speed (a year of weigh-ins at 25% is 38 ms against 34 at 100%), no other file reads a card's zoom or title.
[TESTED] demo in headless Chromium at 1918: WEIGHT, MOOD and SLEEP at 100/200/300% keep title, menu and answer; a really small SLEEP still drops its answer line at every zoom; phone at 390. [UNTESTED] his board.

## 2026-11-16, HOME 1.0.119: a time frame he picks is locked (built the same day)

Tom, answering the sweep: "If I chose a setting manually, the zooming in can't change it", and TRAIN volume and HALF-LIFE should follow the zoom "unless I lock a number". Claude's call, given to Tom: no lock button; picking a time frame from the card's menu IS the lock. To build:
- Picking from Time frame (both menus, the card's and the one near `cfg.days = d[0]; redraw()`) sets `cfg.dlock = 1`; `zoomDays` returns `n` untouched when `cfg.dlock`. A new first item, "Follow the zoom", clears `dlock` (and keeps `days` as the 100% amount). The tick shows which.
- Picks made before this (no `dlock`) keep following the zoom, so his board does not change under him.
- TRAIN volume (`trainvol`, weeks) and HALF-LIFE then read `zoomDays` too.
- AVG WEIGHT never follows the zoom (an average over the days he chose).
- The time frame menu keeps ticking the picked days while a zoomed title says more: Tom, "leave it".
- Zoom showing more data is a Motherbase rule only (Tom: "mobo only for now"), not ui-standards.

Built as specified, in 1.0.119. `ZOOM_DAYS` names the five chart cards that follow the zoom (WEIGHT, the measure card, SLEEP, TRAIN volume, HALF-LIFE); `daysMenu` draws the Time frame list in both the card's menu and + WIDGET, with "Follow the zoom" first on those five. `zoomDays` never takes a pick under a week up to a week, so HALF-LIFE's 3 days zoomed in stays 3. Found on the way: `cutCards` took the body's bottom padding off at 100% while the body was drawn in its zoom, so a chart filling a card zoomed out counted as a few pixels over and was left off whole (HALF-LIFE's chart vanished at 50%); the padding is now scaled by the zoom.
[TESTED] demo in headless Chromium at 1918, by clicking: WEIGHT followed the zoom (90 to 120 days at 75%), picking 30 days locked it through a further zoom, "Follow the zoom" gave 60 at 50%; the ticks move from Follow the zoom to the pick; TRAIN volume 8/16/4 weeks and HALF-LIFE 3/6/12/3 days at 100/50/25/200%, its chart drawn at every zoom. [UNTESTED] his board.

## 2026-11-16, HOME 1.0.120: NEW CHAPTER

Tom: "a reset widget that's just a reset button that removes itself". One
button that opens QUESTS's New chapter. The card stamps `at` when added
(`put`, only for this card); once a chapter starts after that, its draw takes
the card off the layout, with Undo. Tested in headless Chromium.

## 2026-11-16, HOME 1.0.121: the add-a-card hint stays in its patch

Tom's screenshot: the dashed + box sat over WEIGHT and DESK TIME on his wide board. `gapAt` returned an empty patch that runs off the bottom of the board as only the pointer's cell, so the hint drew a full 4 by 3 block (8 by 6 units) from the pointer's column, over whatever stood beside or above it. It now returns the free run's width with `h: Infinity`, and `block` lays its lattice inside it like any bounded patch: cut at the sides, full blocks down. `room.h` is Infinity, so a widget added there keeps its own height. Rule: any patch the hint is drawn in is bounded at the sides.
[TESTED] headless Chromium at 1918, a board shaped like his (a card above, DESK TIME to the right, the patch open below), the pointer at every empty spot: old code 620 by 240 hints over WEIGHT and DESK TIME (his screenshot's size), new code none in 631 spots. Ctrl+R: `tools/sw-check.py` 11 of 11 in WebKit and Chromium, "Ctrl+R once is running the push" included, on TRAIN. [UNTESTED] Ctrl+R inside Main Menu.exe (WebView2, browser keys on), his board.

## 2026-11-16, HOME 1.0.122: the add-a-card hint is the smallest working card

Tom: "Having a big dash box does not look refined at all. Just have it match ... the smallest widget size that actually has a function." Measured on the demo, every widget at each small size: 1 by 1 unit (67 by 30 px) shows something in 9 of 63, 2 by 1 in 16, 2 by 2 (146 by 72, one old cell) in 52, 4 by 3 in 59. The hint is now 2 by 2 units (`BW = BH = U`), replacing the 4 by 3 block of 2026-11-09, and a space smaller than that shows no hint, since no working card fits it. A widget added there still comes in at its own size, cut to the room.
[TESTED] headless Chromium at 1918 and 1300: every hint 146 by 72, none over a card in 631 and 551 spots. Seen in passing, not from this change: on a reload mid-boot the demo logged "Sfx is not defined" and "Cannot access 'homeHeld' before initialization" (redrawHome reached before `let homeHeld`); not chased.

## Needs from BLOCK, 2026-11-16: count from the new chapter

BLOCK 1.0.26 counts its streaks from `Chapter.from('block')`. Three home cards should follow: STREAKS and EVERY & HABITS (`rhAnyState`, a copy of BLOCK's habit maths; BLOCK's `rhStreak` and `everyState` gained a `floor`) count from `Chapter.from('block')`, and CONSISTENCY, whose rows are TRAIN and STATUS facts, not ticks, counts its STATUS rows from `Chapter.from('status')` (STATUS's own cut is `countFrom()`, the later of that and its fresh start); TRAIN reads no chapter (Tom, 2026-11-16), so its rows stay as they are.

## 2026-11-16, HOME 1.0.123: zoomed in, WORK DONE keeps its rows and CONSISTENCY stops spilling

Tom's screenshot: CONSISTENCY's lines ran over the tile below ("^3" over CALORIES) and "100% tracked, same as before" was cut at "befor"; WORK DONE zoomed in vanished. Two causes. `cutCards` treated a table's body as one thing, so one row past the bottom took every row with it and only the column heads stayed; it now looks inside TBODY, THEAD and TFOOT and drops rows whole, and a group heading (COUNTS, AVERAGES) with none of its rows left goes too. CONSISTENCY's tiles are a fixed height (the grid's `1fr` rows) and their lines centred and overflowed both ways; a tile now starts at its top when it overflows (`justify-content: safe center`), hides what spills, and `cutCards` makes it fit: padding tightens first (`lc-tight`), then the change line goes, then the label, never the number. The change line and the unit wrap instead of running off the tile.
[TESTED] headless Chromium at 1918, demo: WORK DONE 14 of 14 rows at 100%, 10 at 150%, 6 at 200%, 3 at 300%, none past the card (old code 1 of 14 from 150%); CONSISTENCY 8 by 5 at 100% keeps all three lines, at 125% and 150% and 8 by 4 the label and number, 8 by 3 the number, no tile spilling (old code spilled in every tile from 125%). A 4 by 4 card at 200% still has no room for the number; it is clipped inside its tile rather than drawn over the next. [UNTESTED] his board.

## 2026-11-16, HOME 1.0.124: every card checked at every size and zoom (`tools/home-sweep.py`)

Tom asked why 1.0.123's glitches were not caught: every check asked only whether something stuck out past a card's bottom, so tiles overlapping inside a card and a card gone blank both passed, and only the cards being changed were ever zoomed. `tools/home-sweep.py` puts each of the 63 widgets on the demo board alone at six sizes and four zooms and asks three things: EMPTY (shows nothing, with room for a 44px line), OVERLAP (two pieces of words drawn over each other) and CUT (words partly hidden by a box). Only rooms at least the smallest working card (2 by 2 units at 100%) are judged; a 1px brush of a line box is not counted. First run: 45 widgets failing.

What `cutCards` learned: big type that does not fit shrinks first, 0.82 at a time and never under 12px (`cutSides`, `data-fit` keeps any size a widget set), then words still cut across or down are left off whole, last first, unless they are the last words in the card. Words ellipsed with "…" wrap instead (`sz-wrap`, DESIGN.md: his words are never ellipsed), unless that takes them past two lines: in a todo beside its tick in the smallest card, wrapping stood one word on each line and the card went blank.

[TESTED] the sweep: 45 widgets failing on the first run, 9 now. Left: WEIGHT, SLEEP, the measure card and TRAIN volume print their axis numbers over each other in a short chart (`shared/chart.js`, foundation need below); IDEAS shows nothing at 2 by 2 (its words squeezed to a few pixels beside the tick and date, as before this change); EVENTS and MEALS keep a "…" at 2 by 2; BODY HEAT and the clock at 4 by 4 zoomed to 200%. [UNTESTED] his board.

**Needs from the foundation (done the same day, from this session: `Chart.grid` and `c.labels` now skip words that would touch, shared/CLAUDE.md):** `Chart.grid` (shared/chart.js) prints a number at every step with no check that the numbers have room, so a chart under about 80px tall prints 80, 81 and 82 over each other (WEIGHT, SLEEP, the measure card, TRAIN volume at 2 by 2). It should skip labels that would come within a line of the one before, the way `timeAxis` already drops dates. `py -3 tools/home-sweep.py weight sleep measure trainvol` checks it.

Also in 1.0.124, BODY HEATMAP: the muscles at 0 sets in the range are one line at the top of the list, "0 SETS Biceps, Calves" (Tom: "show sets done always so that I can see if I did 0 sets"). Tried first as greyed rows at the bottom; on his board the card is shorter than the list, so those were the first rows left off. [TESTED] demo with two muscles forced to 0, at the board's size and taller.

## 1.0.126, 2026-11-16: EVERY & HABITS

The card opens BLOCK on Schedule (`to: ['block', 'schedule']`). Empty, it says "No Every blocks or habits." with ADD ONE, which opens Schedule with the cursor in the Habits box. A habit row shows this period's ticks as dots (words past 14) and the streak; `rhStreakH` copies BLOCK's `rhStreak`, floored at BLOCK's chapter or count-from day. Checked equal to BLOCK on three tick patterns.

## 2026-11-16, HOME 1.0.127: BODY HEATMAP's recovery from sets, and from the log when it can say

Tom: recovery should not be "hyper individualized to me", and should follow "the number of sets done, or how well performance increases per session, calculated against time between sessions". It was 72 hours for every big muscle whatever it did (half a set from a row counted the same as ten sets of bench), and 24 to 48 by sets for small ones.
- **Sets, for every muscle** (`bodyDose`): the window for a full day (6 sets) is 72 hours big, 48 small, the usual figures [ASSUMED, not measured on him]; 1 set is half of it, 9 or more a quarter more. A share from an exercise that also works the muscle counts as its share.
- **The log, where it has evidence** (`bodyLearn`, any person's TRAIN rows, cached per day and set count): pairs of back-to-back days within 4 days that trained the muscle, the hours between, and the median change in estimated 1RM on the same plain-weight lifts. A gap counts with 8 pairs or more, and as not held only past a 2% drop. Held at the shortest gap: an upper bound, it can only shorten the window; not held: back by the first gap that did, it can only lengthen it. Scaled to the day's sets, weighed pairs / (pairs + 20).
- **His log does not have the evidence yet.** Checked on the 16 Nov backup in a throwaway browser: most of his pairs per muscle are 4 days or more apart, and the close ones swing wildly (biceps +50% after a day, -17% after four: the lift and the rep range moving, not recovery). No muscle reaches 8 pairs within 4 days, so sets decide for every muscle today. A made-up log with clear evidence (30 hours apart 5% down, 50 hours 1% up, 20 cycles) gave "back only after about 48 hours".
- The row's hover says why: the sets, and the log only when it moved the window.
- **An untrained muscle is green, never grey** (Tom: "have the body show up as green, not empty and gray if I am untrained for a couple of days ... meant to motivate me to train more often, not guilt me"): ready, at the lowest brightness (0.4; trained muscles 0.4 to 1 by sets). After days off the whole body reads green and the card says "Every muscle is ready to train".

## Vision goals (WOOP) in Plan the day and THIS WEEK (2026-11-17, 1.0.129; the step is VISION GOALS since 1.0.133)

Tom said yes to all ten WOOP points and asked for them joined to plan
tomorrow. Plan the day now asks, after Today or Tomorrow and before BLOCK,
YOUR PLANS: for each goal with a WOOP (`Goals.cards()`, three at most), "If
<if>, then <then>" and a time box. A time writes the timed todo
`woop-<goal>-<day>` (src 'woop', `Goals.cue`) and `wrun.cue`; a blank leaves
it or takes an untouched one back. That todo is the phone's cue and the moment
ROOM's wallpaper lifts the goal's card. THIS WEEK adds under each WOOP goal
its if-then and "Kept K of C planned days this week" (`Goals.kept`). The rule
lives in `shared/goals.js`. Tested in headless Chromium at 1920 by clicking
TOMORROW, typing 23:00 and NEXT; the THIS WEEK line by drawing the card.

## NEXT (2026-11-17, 1.0.130)

Tom: "a widget that only shows the next 1 or 3 next tasks". `WIDGETS.next`, 4
by 2: open todos due today or late in QUESTS's Today order (late first by
priority then time, then today's by the clock, untimed after), ticked through
`Journal.tick` like TODO. Its menu: Show the next task / Show the next 3 tasks
(`cfg.n`, 3 is the default), and Follow the QUESTS filter (part `qf`, on),
which hides what QUESTS's Today filter hides (`Journal.filterShows`, one rule
for both). The line under the title says how many the filter hid. Small and
hover-free because ROOM's wallpaper will frame the board. Claude's call, open
to Tom: the switch defaults to following the filter. Tested in headless
Chromium by drawing the card after clicking a filter in QUESTS.

**1.0.131, the same day** (Tom: "Quest widgets for 1 task, 3 task, tasks only
in a certain project"): three cards in the picker, NEXT TASK (`next1`, 4x2),
NEXT 3 TASKS (`next`, now 4x3 so the third row fits) and PROJECT TASKS
(`projtasks`, 4x4). The count is no longer a menu choice; an old NEXT card
with `cfg.n` 1 keeps showing one. PROJECT TASKS takes its project from the
card's menu or its setup page (`cfg.proj`), else the project with the most
open tasks, and names itself after it (#SKOOL): today's and late tasks in
Today order, then later ones by date (with the day), then No date, 4 shown
and "N more in QUESTS". It does not follow the QUESTS filter. Shared helpers
`dueOfRow`, `openTodo`, `nextOrder`, `taskRows` sit above `tickRow`. Tested in
headless Chromium at 1920 and 390: contents, the project pick, a tick from
NEXT TASK.

**1.0.132** (Tom: "why they wide purple and ugly", picked A, B and C): the three cards draw ruled lines, not plates (`rowlist ruled qrows`), the colour only on the tick box, and are 3 wide. C, the card shrinking to its rows, was not built: it is the auto-size Tom turned off on 2026-11-16 ("the overall widget size should be manually set"); Fit to contents on the card menu does it once.

## One widget for ROOM's wallpaper (2026-11-17, 1.0.134)

Tom wanted the wallpaper to carry the home screen's widgets ("Just put full
widget functionality ... Copy the grid system"). OUTER HEAVEN frames this page
once per widget instead of copying widgets:

- **`?widget=<type>&n=<k>`** draws only the k-th card of that type on his
  board, with its own settings, filling the page on a clear background
  (`html.wmode`, set in the head before the first paint). No such card: a
  fresh one at its factory size. Nothing in this mode saves the board: the
  head's remove, menu and arrows are hidden and the head takes no press, so
  the card cannot be dragged, sized or removed (`wmodeList`, a sparse list,
  so card indices stay his board's).
- **`?widget=list`** (and `sync`) draws nothing and posts
  `{mbWidgets, cards, types, stickies, signedIn}` to the parent, on ready
  and every minute (`wmodeTell`).
- **Typing:** in this mode a focused box posts `{mbTyping: 1}` / `0` to the
  parent, so the wallpaper behind the desktop knows when to hand it keys.
- **STICKY NOTE has several notes:** `cfg.sk` (or `&key=` in this mode)
  stores the note as the setting `lifeos.sticky.<key>`; no key is the old
  `lifeos.sticky`. Its card menu gains Which note once a second note exists.
- **Live sync in a frame:** `shared/cloud.js` connects from a frame named
  `?sync=1` whose top is another site (the wallpaper), never from the
  suite's own frames (`LEAD`).
- Tested in headless Chromium from another origin: one card drawn, header
  hidden, background clear, a keyed sticky saved and `mbTyping` sent.

## A device's status note no longer rebuilds the board (2026-11-17, 1.0.135)

- Found in the session "Graphics redraw glitch": each device saves its own
  `device` row (`shared/report.js`) every few seconds, and live sync pulls in
  every other device's. Each save reached `LifeOS.on`, and HOME rebuilt every
  card. Charts stopped flashing in that session; the rebuild itself was left.
- The kernel's `Rec.on` now skips a change made only of `device` rows. No
  card draws them (DATA's device list is drawn when DATA opens). An empty
  change list still refreshes, since it means anything may have changed.

## 1.0.136, 2026-11-17: FLOW

A card for BLOCK's Flow tab (Tom picked "the box you're on and what comes next on the home screen and the STATUS desktop widget"). Where he is in the flow BLOCK has open (`block.flowOpen`, else the first), one button per way out with its time and the sleep suggestion, Undo on a pick; not started shows Start at its first box; no flow shows MAKE ONE, which opens BLOCK on Flow (`show: 'flow'`). Every rule is `shared/flow.js`, loaded here. Driven in headless Chromium: drawn at Wake up bad with both ways out.

## 1.0.139, 2026-11-18: FLOW is the travel card

Tom: "put the block I'm currently on the top layer, and then show me the next 2 levels", travel down the list, "cool animations". The card body is `Flow.card` (shared/flow.js), the same card as the new FLOW phone app (`flow/`, now on the roster with `phone: 1`). Drawn `quiet` so a board redraw does not replay the lines; where he was looking survives a redraw. Mockup Tom saw: claude.ai/artifact/61ohjQ3WkohnRRVd1LdKsT. Driven in headless Chromium at 420 wide: drawn at Weigh in, travelled to Salt Drink. `.flnow` and `.flway` CSS are left unused.

## 2026-11-30, HOME 1.0.143: one board drawn at open, not two

`LifeOS.on` answers the moment it is called, and `LifeOS.ready`'s `go()` drew the board straight after, so every open built every card twice (about 0.9 s of work at a 4x CPU slowdown, measured on his backup). The first answer now only reads the layout (`homeBooted`); `go()` draws it.

## 2026-11-30, HOME 1.0.145: every board its own widgets, and a board button

Tom: "a small discrete button that would let me swap between my layout sizes", and "each layout to have completely different widgets with their custom settings unique to each".
- **Each board is a row**: `lifeos.board.tab`, `.std`, `.wide`, each `{cards, at}`, every card with its spot in x, y, w, h and its own settings. A card added, removed or changed on one board is never seen on another. `at` keeps an emptied board's row alive (live sync keeps no empty list); a row with no `cards` is a board emptied on purpose.
- **Migration is lazy and writes nothing**: a board with no row is worked out from `lifeos.layout2` the old way (`toWork`, `W`/`T` spots, letters stripped) each time it is read, and saved as its own on his first change to it. `layout2` is never written again, so untouched boards start from exactly what he had.
- **The board button** (`#btnBoard`, left of + WIDGET): the board's name as a quiet word (SMALL, 1920, WIDE), brighter when picked by hand. Its menu: Follow the window (the old width rule, naming the board it gives), Small, 1920, Wide. The pick is per device in localStorage `lifeos_board_pick`, not a setting: synced, Small picked on a laptop would land on the 3840 screen. Hidden on a phone, which still stacks the 1920 board.
- **ROOM's framed cards** (`?widget=`) wear the board for the frame's whole screen (`screen.width`), never the frame's width, which would always be Small.
- **Undo goes to the board it was made on** (`onBoard`): a remove undone after a switch or resize puts the card back on its own board and leaves the one on screen alone.
- **Reset** on a board also brings back any starting widget taken off that board; cards he added stay, placed after.
- Shared on purpose: what a card shows from his data (a sticky note's text, LIFE's birth year, alarms) is data, not a card setting, so it reads the same on every board.
[TESTED] headless Chromium, a seeded shared board with `W` and `T` spots: 29 of 29 (nothing written on open, wide card on its `W` spot, a setting changed on WIDE stays off 1920, remove on WIDE then Ctrl+Z on 1920 restored WIDE only, pick kept over reload, auto at 3000/1920/1200, emptied Small stays empty, phone has no button, no page errors); `_review.html` 238/238 at 1280 and 254/254 at 390. [UNTESTED] WebKit (no WebKit in the cloud session), his real board, ROOM's wallpaper.

## 2026-12-01, HOME 1.0.146: the board button sizes the window

Tom: "I expect this to actually resize the actual window". Picking Small, 1920 or Wide now asks the window for that board's width (`sizeWindow`): Main Menu.exe gets `mbsize:<board>:<css width>` (`MenuApp.cs`, `SizeFor`: Small 1280 and 1920 at that width and full height on the screen the window is on, Wide or a 1920 that fills the screen maximised, a board the screen cannot hold leaves the window alone); an installed app window is asked with `resizeTo`; an ordinary browser tab cannot be resized by a page, so there it only picks the board, as before. Once the window has the picked board's width the pick is let go (`letPickGo`), so dragging the window narrower later changes board as it always did. [TESTED] headless Chromium with a stand-in host: the message sent, Wide drawn while waiting, the pick let go at 3840, std again at 1920, Small kept picked when nothing resized; the 29 checks from 1.0.145 still pass.

1.0.147, 2026-12-02: ELEMENT DOSES shows the mg of the mineral itself under each powder ("453 mg potassium"), following the box as he types; ELEMENT 1.0.13 always lists the pre-workout salt on a training day, so there is a sodium box.
1.0.148, 2026-12-02: ELEMENT DOSES is cut in order (`cutInOrder`, `data-cut-order`): from the first dose that does not fit to the end, with a line naming what was left off. Cut one by one, the salt went and the next heading slid into its place.
1.0.149, 2026-12-03: ELEMENT DOSES fits its 4x4 size: one line per drink (short name and time left, `.mixline`), each dose a tile with the mineral symbol and its mg over the grams box (`.mixt`), the powder name in the tooltip. Tom: "make them fit on that size".
1.0.150, 2026-12-04: MERALCO card. Prepaid KLoad has no due date, so it counts down to when the load runs out: top-ups are WEALTH's spend rows naming Meralco (`bill-` ticks left out) plus TOPPED UP ones typed on the card (`lifeos.meralco`), the rate the last three loads over the days they covered. Tom tops up at power-out from now, so two typed top-ups in a row are a measured reading. [TESTED] demo store: rate, run-out date, a typed top-up saved and redrawn, the button kept when the card is full.
1.0.151, 2026-12-04: MERALCO top-ups carry a time (typed ones; a statement line reads as noon), the countdown is in days and hours, a `bill-` row counts when a `recon` names it (five real loads were skipped), and a Meralco refund (`paid`) takes away the load it returned. Tom: "there should be a time for the entries".
1.0.155, 2026-12-27: ELEMENT DOSES is one table: every drink's doses sit in the same columns (`--cols`, the most doses any drink has), the name column fits "PRE 6:38 AM" on one line, and the grams box no longer covers the mg. A tile too narrow for its mg leaves the mg and the g off, never the dose. Tom: "we need to fix this as well". [TESTED] headless Chromium, 6, 8 and 12 units wide and a phone, all 25 themes at 8 x 8; in Dragon Quest, Minecraft and Pop the taller type still leaves NIGHT off at that height, as before.

## 1.0.156, 2026-12-28: NEXT 3 TASKS is his three, picked here

Tom, 2026-12-28, after "I don't want status to really be touched": "Build it
there". The picks built into QUESTS and BLOCK on 2026-12-19 were never used,
because he opens neither; the PC opens HOME every day.

- The card draws `Tasks.three(day)` (shared/tasks.js): picked tasks to tick,
  then offers, each with a swap and PICK. Daily quests sit under them, a done
  one kept in its place (the ticked copy whose `of` is the quest).
- From 6pm, or once today's three are done, it asks for tomorrow's three, and
  stops offering for today. After midnight tomorrow's picks are today's.
- The QUESTS filter hides an offer or a daily quest, never a task he picked.
- Too short for all of it, it says "N more in QUESTS" (`data-cut-order` set
  to `count`). An old NEXT card with `cfg.n` 1 still shows one task.
- Put on his 1920 board under ELEMENT DOSES. The Wide board has no free spot
  above the bottom of the window, so it was left alone.
- If it is still unused on 2027-01-11, the place was never the problem: stop
  building on it.

## 1.0.157, 2026-12-28: LOG CALENDAR

Tom: "I want a calendar widget from LOG". LOG's Calendar view as a card (`logcal`), under LOG in + WIDGET, 8 x 7; the older CALENDAR (dots, training, any bullet) stays.
- **LOG's rules, copied: change both.** Which day a line sits on is `indexJournal`, what shows is `gridHTML` (the day's line, bullets with `cal`, every P1), the sheets write as `noteDialog` and `removeLine` do. Sunday or Monday first and the kinds shown are read from LOG's settings. Days after today are blank, as in LOG. Only `cal` and P1 lines are placed, so a redraw stays cheap.
- **Presses**: a date opens LOG on it, a box ticks, a bullet opens to edit, blank space opens the day with its whole lines and a box to add (added with `cal: 1`, "p1" read).
- **Cutting is its own** (`WIDGETS.logcal.cut`, `data-own-cut`): a square shows whole lines and "+N" for the rest; `cutCards`, `cutTexts` leave it alone.
- **Under 38rem wide** (any phone) it shows marks only and the whole square opens the day; a CSS container query sets `--slim`, which the code reads.
[TESTED] headless Chromium at 1920x1000 and 390x844: the same lines on the same days as LOG's own Calendar on seeded rows, tick, add, edit, delete and undo, months, a date opening LOG. [UNTESTED] his board.

## 1.0.158, 2026-12-29: his 1920 board rebuilt, EAT, LOG 3 DAYS

Tom: "What I want is a practical, I know what to do with my life at a glance. I know what needs work. I can see my log entries. I can see what I've been doing for the past month. For the past 3 days, for the past week. I know how many calories I have left. I know what I have to eat, what I have to drink."
- **His 1920 board** (`lifeos.board.std`, his row, not `DEFAULT_LAYOUT`), eight cards, 24 by 22 units, no scroll at 1080: TODAY 5x22; NEXT 3 TASKS 5x7 over THIS WEEK 5x15; LOG CALENDAR 9x13 over LOG 3 DAYS 5x9 and WORK DONE 4x9; EAT 5x12 over ELEMENT DOSES 5x10. LOG CALENDAR needs 9 units to show words; at 8 it draws marks only.
- **EAT** (`eat`): calories and protein left by `statusTargets`, KITCHEN's planned foods for today not eaten (a press opens KITCHEN, which owns that tick), then foods he has logged that fit, most protein for the calories first, 10g or more, nothing over half the day's calories. A press logs one with `logFood`, with Undo.
- **LOG WEEK has a Time frame**: 7 days as before, or 3 days with every entry and event he wrote under its day.
- **WORK DONE can show the last 3 days**, and its header reads "last 3, 7, 30 days".
- A wrapped line in a card may run to three lines before its words are left off (was two).

## 1.0.160, 2026-12-29: that board at his window's real size

His Main Menu window is 1918 by 993 inside, not 1080. LOG 3 DAYS keeps all
three days: the day showing the most entries gives up its earliest until the
card fits, and its name says how many more LOG has (`logweek.cut`). The empty
space kept under the cards gives way when the cards themselves fit, so the
page no longer scrolls by it (`fitGrid`). A section heading in TODAY with no
row left under it goes too. A linked todo in NEXT reads in the card's colour,
not the browser's blue. Test a 1920 board at 1918 by 993.

- A wrapped line in a card may run to three lines before its words are left off (was two).

## 1.0.161, 2026-12-29: LOG CALENDAR takes LOG 1.0.40's look

The card is drawn as LOG's rebuilt Calendar (Tom: "very close to Google Calendar", for LOG): events, P1s and spans solid, other todos tinted, a timed line a dot and its words, the day's line grey, today a filled circle, the days either side of the month shown. LOG's `period` spans are bars (a new Show part, Spans). The arrows go past this month.
- **Days to come** hold todos (written today, `due` then), events and spans; entries and ideas are not offered. A press on one opens its sheet here, since LOG's other views end at today.
- **Copied from LOG, change both:** `lcInks` is `calInks`, the order is `calLines`, the lanes are `spanBars`. A todo's earlier days no longer show it, as in LOG.
- The day's line still takes two lines here (LOG gives it one): most of his days hold nothing else.

## 1.0.169, 2026-12-30: the day summary is back

Hidden by mistake the day before (`log/CLAUDE.md`, The day summary always shows), so everything below about the day line no longer holds. RECAP and LOG WEEK read a week through `Journal.weekText`.

## 1.0.162, 2026-12-29: the day line hidden, spans called contexts

Tom: "rename span to contexts" and "Delete the dayline concept entirely from everywhere I think or just hide it completely for now". `Day.line` in `shared/day.js` is the one switch (`log/CLAUDE.md` has the list).
- **LOG CALENDAR** has no day line and no Show part for it; Spans reads Contexts.
- **LOG WEEK and LOG 3 DAYS** are the entries and events each day holds, beside its name. Short of room, a day gives up its earliest lines but keeps one (two at 7 days), then the oldest day goes whole. The week recaps stay on LOG WEEK.
- **RECAP**'s Today is What got done only.

## 1.0.163, 2026-12-29: LOG CALENDAR says what was trained

As LOG 1.0.42: the body parts TRAIN has working sets for (`Muscles.trained`), a Show part called What you trained. It is the day's last line here, so on a full day it gives way before a bullet does. Kept in `logcal.tr` until a set or a lift changes.

## 1.0.167, 2026-12-29: Keep it short, a card says one thing first

Tom, on his 1920 board: "it's quite cluttered when you look at everything in totality". Counted on a picture of it: about 105 lines of text in 8 cards, every title the same weight, gold doing seven jobs, boxes inside boxes.
- **Keep it short** is on every card's menu (`cfg.q`, `isShort`), off until pressed, desk only. The title steps back, the side note and colour strip go, plates become thin lines. No other board and no client's changes. The hover remove button sits beside the menu (1.0.172): with the side note hidden it had landed on the name, and no card could be moved from there. Whatever goes in a card's head leaves the name free to grab.
- **TODAY's top task is the biggest thing on the board** (Tom, 2026-12-30: "as big as reasonable so it's eye catching"). `bigTop` picks the largest type that keeps it on two lines, breaks no word and leaves every row under it (1.0.173).
- Six widgets also draw less (`brief`, or `isShort` in `draw`): one main thing, a few plain lines, the rest one press away (`foldLine`; what is open is in `SHOWN`, never saved).
  - TODAY: what is on now, else next, big; the next six; "N more" and "N missed" at the foot. A missed row never takes the top.
  - NEXT 3 TASKS: the daily quests fold to one line. THIS WEEK: worst goal first, where it stands, its next step; the weeks, the if-then and both buttons are on the goal's page and the menu.
  - EAT: the number big, six foods. ELEMENT DOSES: the first drink with something left is open, a finished one steps out of the way. WORK DONE: no headings and no day counts; a figure from under half its days is grey, the count on hover.
- `.qfoot` sits at the card's foot with its room kept, and `cutCards` leaves it alone: cut, there was no way to close the list.
- Looked at for this: Apple's widgets page (balance density, one glance then a longer look, 16 margins) and `linuz90/fab-dashboard` on GitHub (small cards stay flat).

## 1.0.168, 2026-12-30: a board for a 3440 x 1440 screen

Tom: "we could use a 3440 1440 mode cant we". Until now that screen wore the Wide (3840 x 1080) board shrunk to 87%.
- **The fourth board**, `uw`, row `lifeos.board.uw`, called 3440 on the board button. A window 2880 to 3640 wide AND 1150 or taller wears it. Both are asked, so a window dragged narrower on the 3840 x 1080 screen keeps Wide.
- **How it starts** (`startUw`, worked out in memory, saved on the first change like every board): the 1920 board's cards, edges and zoom opened out to 43 by 30 units (`spread`), and a right-hand column of the first three widgets his own Wide board has and the 1920 one lacks. Somebody with no Wide board of their own gets LOG CALENDAR and WORK DONE in that column (Tom: it is for "everyone"). Reset on this board goes back to that.
- Stretching the cards without the zoom left each about half empty, so the zoom goes up with them, except on charts that read zoom as fewer days.
- `MenuApp.cs` `SizeFor` knows `uw`: 3440 wide, or maximised where that fills the screen.
- **Also fixed, every board:** a card dropped or resized onto others was saved before they were pushed aside, so a reload found two cards on one spot and could swap them. Saved again after the draw.
[TESTED] headless Chromium at 3438 x 1353 on his boards from the backup: 15 of 15 (nothing written on open, no overlap, a real title drag kept over a reload, 1920 and Wide rows unchanged, the pick, Reset). [UNTESTED] a real 3440 x 1440 screen.

**1.0.181:** `spread` and `startUw` are `Cards.startUw` in `shared/cards.js`, so the native Main Menu starts the board the same way.

## 1.0.170, 2026-12-30: a card moves by its name too

Tom: "I seem unable to change the locations of widgets". The name in a card's title is a link to its app, and it refused every drag; only the empty part of the title moved a card. Now a press on the name opens the app and a drag from it moves the card (`startMove`, 4px of slop, `liftCard`), and a mouse no longer opens the card menu by holding the title or pulling it away fast (`Mobile.hold` there is a thumb's; right click is the mouse's).
[TESTED] headless Chromium, real mouse drags on his boards from the backup, grabbed by the icon, the name, the middle and the right of the title, half of them held 0.7 s first: 57 of 57 landed where dropped on the 3440, 1920, Wide and Small boards; a press on a name still opens its app.

## 1.0.171, 2026-12-30: a press on LOG CALENDAR takes a bullet or a summary

Tom: "I should be able to pick if it's a bullet or a summary for that day". The day's sheet (`logDaySheet`) has Bullet and Summary at the top. Bullet is as before and is what it opens on. Summary shows one box holding the day's summary, already filled when there is one; Enter or SAVE saves and closes, CANCEL leaves it, saving it empty removes it. A press on a summary, on the card or in the sheet, goes straight to it. Words typed before switching come along when that day has no summary. A day to come has no summary, so no choice. Saved by LOG WEEK's `save`.

## 1.0.177, 2026-12-30: ELEMENT DOSES says it in words

Tom, of the short card's "K 453 mg" over a column of "2 left": "This is unclear to me". `Cards.doses` (shared/cards.js) names the powder in full with the mineral's mg under it, and a closed drink lists what is still to go in it, in grams (a typed amount not yet ticked counts, a zero is left out). The full card keeps its symbols and tiles.

## 1.0.177, 2026-12-30: a card moves from anywhere on it

Tom, third time that day: "I still seem unable to move widgets around", his screenshot a drag selecting words, no remove button on the card under the mouse. Both follow from `FINE` being false: the media query was read once at load and believed for good, so no card got a drag, a corner or a remove button. Read off the picture, never in his window. Also true whatever it said: only the title strip moved a card, and letting go over empty board opened + WIDGET.
- `startMove` is on the whole card for a mouse or a pen, never a finger. `NOT_GRIP` is what keeps its own press: controls, boxes, charts he runs the pointer along. A drag may start on a closed line (`.qfold`); a press still opens it.
- `FINE` and `html.mouse` turn on at the first mouse move. New mouse-only CSS on a card goes under `:where(html.mouse)`, not the media query.
- `dropClick` swallows the click that ends a drag. `fitBoard` rounds edges: rounding a place and a size apart made cards overlap, and THIS WEEK was pushed under the board.
[TESTED] headless Chromium at his window size (1718 x 1360) and his seven cards, with the query true and forced false: 27 of 27 drags each, from the name, the head, a row and the foot; no words selected, nothing opened.

## 1.0.177, 2026-12-30: LOG CALENDAR's dates at the left

Tom: "Why are the numbers middle aligned". Google centres them over bars that fill the square; these lines start at the left, so the date and weekday do too. Dots, in a narrow card, stay centred.

## 1.0.182, 2026-12-31: a line can be whole day

The LOG CALENDAR line sheet has the "Whole day" switch LOG's box has, saved by `Journal.lineTimes`. Rules in `log/CLAUDE.md`, Whole day.

## 1.0.183, 2026-12-31: cards told apart, late tasks in red

Tom, after swapping one TODAY card for another: "We need to distuiguish better between widgets, especially ones from the same module", and "It's 9:35, I'd like these tasks to show up in red".

- **Both were the same widget**, one kept short. They are now TODAY'S SCHEDULE and TODAY IN SHORT, and + WIDGET offers each.
- **No two names alike, and no two cards of one app with one drawing.** Each card wears its own drawing in its app's colour, short ones too; the app's own picture is off the cards. `widgetFaults` fails a clash or a card with no drawing. The twelve cards Main Menu.exe draws have name and drawing in `Cards.FACE` and `Cards.nameOf` (`shared/cards.js`); the rest in `nm` and `WIC`.
- **Red (`.row.late`, `--late`)** is an unticked task whose time has gone, time and words. An entry or event is never late. The minute timer redraws when one more goes late.
[TESTED] demo board with his four lines at 9:35pm: 7:20am, 8:05am and 1:00pm red, the 9:41am entry plain, a 9:36pm task turned red by itself.

## 1.0.184, 2026-12-31: HALF-LIFE says its days

Tom: "Half life widget should have a better sense of date and time frame". The dates sat under the last strip only, and on a full card that chart is the first thing left off (`cutCards`), so no chart had any. Now every chart has a line at each midnight and its days named under it ("Mon 28", with the month when there is room, every 2, 3 or 7 days when there is not), counted back from today. The axis runs to the end of today, so a day is always one width. The title says the time frame ("7 days, Dec 25 to today"; a card under 4 wide says only "7 days"). A last dose says how many days ago. "now" beside it is gone: it read as part of the last dose. No strip is taller than before.
[TESTED] headless Chromium, made-up doses: 7, 14 and 30 days at 3, 5 and 8 wide, a hovered point, and 390 wide.

## 1.0.185, 2026-12-31: TODAY'S SCHEDULE says the top task once, bullets where he wants

Tom: "Top task appears twice" and "How can I configure if I want bullets to appear before/after tasks or in chronological order".

- **The task in the band (NOW, NEXT, STILL TO DO) is left out of the list** while the band is shown; with Now and next off it is in the list as before. It still counts in the ring and the header. The band carries its routine and length, which only the row said.
- **Card menu, Bullets:** In time order (the default), Before tasks, After tasks (`cfg.notes`: none, `before`, `after`). After means after the open tasks; done ones stay last. Not offered on the short card or with entries, events and ideas switched off.

## 1.0.186, 2026-12-31: fewer widgets

Tom: "What other widgets are dumb". He picked "Remove 7 and merge the repeats", then "Shift left": nothing a card showed may be lost.

- **Off + WIDGET:** CALENDAR (its day list was cut off below the card, its dots were on every day), DAY PLAN, STREAKS, TICKED TODAY (DAY LOG), TASKS BY PROJECT, THE YEAR, APPS.
- **Merged:** MONEY THIS MONTH (in, out, net), UPCOMING BILLS (with NEXT BILL's big first line and the bills too far off to have a todo), WEIGHT (AVG WEIGHT is "Averages, no chart" on its menu, `v: 'avg'`), IDEAS & EVENTS (`written`), ADD A BULLET (`add`, the kind picked over the box).
- **What stands where an old card stood** is `Cards.RETIRED` (`shared/cards.js`), read in memory and saved on the next change, never on open. The native Main Menu and ROOM's `?widget=` address ask it too. A widget taken off goes there, never just deleted. THE YEAR and APPS leave their spot empty.
- **Kept from the old ones:** STREAKS is TICK LIST's "Whatever is on a run" (`onrun`); each project's open count is on PROJECT TASKS' menu; the daily "Plan the day" switch is on TODAY'S SCHEDULE's menu.
- **DAY PLAN is `hidden`, not gone:** one already on a board keeps working, since nothing else sets its times and the CLAUDE panel writes them.
- **OPEN TASKS starts with what is due**, in QUESTS's Today order. By age alone, its 12 rows were his oldest of 649.

## 1.0.187, 2026-12-31: NEXT 3 TASKS is the next three, and a task opens

Tom: "what it's actually supposed to do is to show just literally the next 3 to do items". This replaces 1.0.156's picking.

- `Cards.next`: the first three open tasks in QUESTS's order. His own picks for today lead, then today's by the clock and priority, then overdue, newest first, then what is coming. No PICK, no swap, no tomorrow's three at 6pm, no daily quests fold. Late ones red (1.0.183). `cfg.n` 1 shows one.
- **A press on a task on any card opens it whole in QUESTS** (`Cards.goOf`); the box still ticks it. A Claude-written task carries one line of what it is (`gistOn`).
[TESTED] his real rows, web and Main Menu.exe in Wine at 1920 x 1080.

## 1.0.188, 2026-12-31: the last two repeats

- **NEXT TASK** is NEXT 3 TASKS with "How many, Only the next one" (`n: 1`). A board with both keeps the three.
- **NEXT DRINKS** is ELEMENT DOSES, which lists every drink still to take with its grams. `Cards.drinks()` still feeds that card.

## 1.0.189, 2026-12-31: LOG CALENDAR is CAL, and a right click picks what it shows

Tom: "I want it to just be summaries and events and contexts", "I should be able to right click the calendar widget and pick what's shown on it currently". The card's key is still `logcal`.
- Summaries, events and contexts to begin with. Everything `CalBook.LAYERS` has but Google Calendar is a tick at the top of the right-click menu (`lead` on a widget: rows put first), saved on that card (`cfg.show`). The menu comes back after each tick, and the press that closes it does nothing else (`picks` in `UI.menu`).
- **Off the card unless he picks it:** P1 todos and what he trained, both on before. LOG's own Show panel no longer reaches this card. A summary he had taken off (`cfg.off`) stays off.
- Bars wrap. A line that does not fit is shortened, never dropped (1.0.193).
- BLOCK is a strip along the foot of each day, in his colours; a press opens BLOCK's Plan on that date. The title opens CAL.
- Main Menu.exe draws all of it (`Month` in `Board.cs`).
[TESTED] headless Chromium at 1920 and 390 wide and Main Menu under Wine at 3440, made-up rows. [UNTESTED] his board.

## 1.0.190, 2026-12-31: ELEMENT DOSES' grams look like a box

Tom: "This widget could be a lot better, the number inputs don't even look like they're editable". The short card and the native one drew the box's edge only on hover. Both now draw it always (`.mixq .mb-input`; the `grams` style in `Board.cs`). A closed drink is a small table (`lines` from `Cards.doses`), one powder a line, its grams under the boxes' own; when that would leave a drink off the card, every closed drink goes back to one line (`.mixq.tight`, `DoseRows(d, true)`). The drink's time sits beside its name open or closed. Rule: a box he can type in looks like one before the mouse is on it.
[TESTED] Main Menu.exe under Wine with made-up rows: click, type, Enter, open another drink (the typed amount stays), tick (the `dose` row is written), at heights 13, 10, 8 and 7. Web in headless Chromium; `_review.html` 278/278 at 1280, 294/294 at 390. WebKit on the PC 294/294.

## 1.0.191, 2026-12-31: PROJECT TASKS switches at its name

Tom: "I like this widget, it could be improved. We should also make changing the relevant project easier".

- **A press on the name opens his projects** with how many are open, the empty ones last (`W.pick`, `W.pickSay`: any card whose name is a choice can have them). The name used to open QUESTS; that is the menu's last line now, at this project, and so is "N more in QUESTS". A drag from the name still moves the card.
- **As many tasks as the card has room for,** not four. On a phone, four.
- **Late is red** (`taskLate`: its day has gone, or its time today) and the header counts it apart: "7 open, 1 late", where it said "1 due today" for a task two days late. A task due today says "today". The day on a late row is red on short cards too.
[TESTED] demo board, made-up project of 11: 7x8, 7x17, 5x9 short, 390 wide; switched, dragged, opened in QUESTS at the project.

## 1.0.191, 2026-12-31: one list of apps

Tom: "Remove the division between Tom apps and universal apps for me". The dock had his own apps behind a line since 2026-09-14, and none could cross it. The line and the two groups are gone, here and in Main Menu.exe's dock: one list, any app dragged anywhere. `mine` stays on the roster, since the client build drops those apps by it, so a client's dock is as it was. LINKS keeps its two lists: they are two addresses.

## 1.0.192, 2026-12-31: nothing on a card moves under the mouse, and a short list uses its height

Tom, two recordings: "What do we get from the widget moving like this on mouse over", and "If I make it smaller I lose the 3rd Main quest. If I make it bigger I get an awkward empty bottom margin".

- **The remove button's place is always kept,** 24px, its drawing shown with the mouse. New hover rules on a card change paint only, never size.
- **What a chart says in the header goes through `headSay`:** the header's height and the title's width are held, and a longer line takes two lines in the same height. Never set `.sub`'s words by hand on hover.
- **A title that would wrap beside its line** keeps to one while the line takes two (`headFit`: `two`, then `tight`, then `low`).
- **How many rows fit (`cutCards`):** the space under a row's words may stand in the card's edge. Counted twice, the third goal went at 282px with room for it. Same in Board.cs, `Fit(own)`.
- **`growRows`:** on a short card whose list is last, a strip too low for another row goes to the rows, 24px each at most. Board.cs: `Fit(grow)`, on GOALS THIS WEEK and NEXT 3 TASKS.
[TESTED] demo board: title, chart and rows measured before, during and after the mouse on 12 cards, 383 to 541 wide, none moved; three goals of his size all stand at 282 and fill 324.

## 1.0.193, 2026-12-31: CAL shows words, not "+1" over an empty square

Tom: "the widgets are sloppy". At 10 by 11 with his rows, 27 of 35 squares read "+1" over nothing: a summary needing three lines in a two-line square was left off whole.
- The first thing that does not fit shows as many of its lines as do, ending in "…"; "+N" counts only the ones after it (`cut` in `WIDGETS.logcal`, `Short` in `Board.cs`).
- Short of room, the weeks take turns, a line each, so one long day cannot leave the week under it with no line. Too short for every week's dates, the weeks around today stay.
[TESTED] his rows, web at 1701 wide and 26 sizes, Main Menu.exe under Wine at 1701. [UNTESTED] Main Menu.exe on Windows; it needs a build.

## 2026-12-31, HOME 1.0.195: the widget sweep, and what a card may never do

Tom: "Clearly from my last 2 inputs, the widgets are sloppy." He had been the one finding each fault. `tools/card-check.js` now asks for them, and `_review.html` runs it over every widget, alone on the demo's board, at up to seven sizes. The old build (1.0.191) fails 80 times; this one, none.

Rules it holds every card to:
- The name stays on one line. "N more" only when there is no room for one more. A heading and its rows stand or go together. Figures in a column end on one line. No words cut in half or over each other.
- The mouse coming over a card moves nothing. A box he can type in has an edge at rest.
- **Anything he wrote opens on a press.** Wire it with `opens(node, to, name)`: a task goes to QUESTS, a bullet, event, idea, context, day or recap to `['edit', what, day, key]`, its sheet. The scroll stays put.
- **A right click on a thing is about that thing** (`itemAt`, `itemMenu`; the list is `Cards.menuOf`, shared with Main Menu's Board.cs, a task's from `Quests.menu`). The card's own menu is its last line, the dots, and a right click anywhere else. Removing says "Remove this card".
- A name with small arrows goes in the title row, not a row of its own: a widget hands it over as `body._head` (CAL).
- The dock drops its names before it hides an app (`nav.bare`).

## 1.0.196, 2026-12-31: a board size is a whole screen

Tom: "when I click a board size I want the window to occupy that much size if it was full screen". A press gave the width and kept the height of his screen, so 1920 on his 3440 x 1440 was 1920 x 1392, and pressing it again changed nothing.

- **The window he sees is that screen:** Small 1280 x 800, 1920 x 1080, 3440 x 1440 (`SizeFor` in `MenuApp.cs`, `WANT_W` and `WANT_H` here). One that does not fit is made smaller in the same shape (1.0.199).
- **Wide fills the screen.**
- **It keeps the side of the screen it is nearest** and sits flush there: Windows' see-through border is not counted (7px of gap before).
- A window dragged by hand still picks its board, and a browser tab still cannot be resized.
[TESTED] hidden Main Menu on Windows, 3440 x 1440: all sizes from a window, maximised, near the right edge and from his own 7px off; a second press moves nothing. Safari check 306 of 306.

## 1.0.198, 2027-01-01: GOALS THIS WEEK leads with today's main quest

Tom asked for only one main quest a day. The card's first row is that step (`Cards.step`, from `Tasks.step`): a tick, the name, Swap. A press opens it in QUESTS. Kept short, each goal no longer says its own "Next:", so there is one thing to do on the card, not four; with no step to give, the lines come back. All three goals still fit his 9 x 8 card. NEXT 3 TASKS is untouched.

## 1.0.199, 2027-01-02: a board size keeps its shape on every monitor

Tom picked the same size on two monitors: "the ratios were different". A size that did not fit took the screen's shape, so 1920 beside a taskbar was 1920 x 1032 on one screen and 1920 x 1080 on another.

- **Small, 1920 and 3440 are 16:10, 16:9 and 43:18 on any screen.** Too big for the room beside the taskbar means smaller in that shape, with space left over: 1920 on a 1920 x 1080 screen is 1835 x 1032, 3440 on a 3440 x 1440 screen is 3325 x 1392. Only Wide fills. Same sums in `SizeFor` (`MenuApp.cs`) and `sizeWindow` here; change both.
- Our reading, and our choice over filling the screen; which size and monitors he used is not known.

## 1.0.200, 2027-01-02: a shrunk size keeps its board

Tom's home screen is 3840 x 1080, so the 3440 size there is 2465 x 1032, and by its width that is the 1920 board. The board he pressed now stays, drawn to fit, until the window is another width, and Main Menu keeps it over a restart (`Held` in `MenuApp.cs`, `held=` in `menu-app.txt`; `sizedAt` here). His press of 1920 there had given 1920 x 1032; it is 1835 x 1032 now, so no longer exactly half that screen.

1.0.201: the page remembers over a restart that the pick came from a size press, and at what width (`SIZED_KEY`), so dragging the window afterwards lets it go there too. Main Menu no longer opens 7px shorter than it closed.
