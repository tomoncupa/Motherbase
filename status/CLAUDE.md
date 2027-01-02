# STATUS (CLAUDE.md)

Governs `status/` only. The repo-root `CLAUDE.md` and `DOCTRINE.md` still apply
and win any disagreement.

## History, moved from the root brief on 2026-09-22

What was built and watched, newest last. Moved here verbatim so the root brief
stays small enough for per-module sessions.

**Rules kept from the build stories** (the stories: HISTORY.md: History).

- Counting calories is a switch (Settings, Track, Count calories, per device). Off, the calorie and protein pillars leave the grade and the `sentfood` field takes their place; the Food tab and the Protein tile go with them.
- The desktop half exists only with `?desktop=1` (STATUS.exe): the widget strip, the status check and desk time (`screen`, `deskon`). A phone or browser tab writes none of it.
- What the strip says and does is `shared/strip.js` (1.0.139), asked by the page and by the native strip, `desktop/native/Widget.cs`. Change a rule there, never in either drawing; a change to how the strip looks is made in both, because clients still have the page's.
- With `native=1` (Tom's STATUS.exe since 1.0.143) the page is only the whole app: no strip, check, overlay, desk time or guesses. `NATIVE` guards each; anything new that runs unasked on the desktop needs the same guard and a home in `desktop/native/`.
- The status check never goes away until answered: whole screen unless he picks Red dot or Pop up, no close, no Skip, no give-up timer; SAVE is the only exit. One per night in quiet hours; the phone check is a setting, off by default.
- The pushed check (1.0.133) is per phone, off until switched on in TRACK, and goes by the DESKTOP timer's settings and `check.at`; the sender is `tools/push-send.js` (CLOUD.md, The status check on the iPhone, pushed). A tap opens `status/?check=1` or messages an open STATUS (`pushOpen`).
- What Today shows, how a day is graded, the TDEE estimate and what a reading or a line writes is `shared/status.js` (1.0.150), `StatusBook`. Change a rule there. `adherence`, `scoreFor`, `countFrom`, `remaining`, `TD` and `WM` named below live in it now; Food asks it too (1.0.152): what a typed row, an amount or an edited food saves. So does Money (1.0.153), and Report (1.0.154): its sentences, its chart points and the drawing of each chart (`weightDraw`, `dayDraw`, `wearsDraw`). Tom's Main Menu.exe draws all four tabs from it too (`desktop/native/Status.cs`, `Food.cs`, `Money.cs`, `Report.cs`): a change to how one looks is made in both.
- When a check is due, what it asks, what SAVE writes, the week look-back, desk time and the overlay's settings are `shared/check.js` (1.0.141), asked by the page and by `desktop/native/`. Change a rule there. The `deskBack`, `deskHeld`, `lookFactors` and `lookSaid` named below live in it now.
- A food label is read in the unit it is printed in (`UI.amount`, `NUT_UNIT`); a box is rewritten on leaving so the conversion is seen.
- A blank food figure is not known, never 0: left off the meal and the food, shown as `-`.
- A bullet has Start and End (stored as `at` and `dur`) and a mood; BULLETS settings switch times and mood off whole or per kind (`Journal.asks`). A bullet mood is also a Mood reading.
- Report past 1024px is CSS columns; Day keeps one column. `draw()` holds a draw that arrives mid-draw (`drawOnce`).
- Install files: `status/manifest.json` and its icons.

## The week look-back (Tom, 2026-12-29; 1.0.138)

Tom: "We want to know what happened, why, and how to improve it." He turned down two drafts that were forms (a table with "What did this week teach you?" was "an eyesore" and "a bad prompt"; a pick-a-day form was not the best we can do). What he approved reads his rows first and asks for one change.
- **When.** After SAVE on the first check of the day, STATUS.exe only, in the check's own window (`lookOpen`, `lookDraw`), once per ended week. Handled is `look` on the week's `recap` row or the setting `look.done`; missed days offer it the next morning. Skip this week is there because it asks for thought, unlike the check.
- **Which week.** LOG's week groups that are seven days (from the 1st, 8th, 15th, 22nd). Days after the 28th belong to no look-back.
- **What happened.** One headline: training when it moved two days or more, else whichever of training, sleep, mood and energy moved most beside its last eight weeks. A summary that names a body part counts as trained (`lookSaid`), said on screen, and Save ticks it.
- **Why.** `lookFactors` is a fixed list with the one direction worth offering. Eight weeks, at least 8 days on each side, a real gap (looser for training, a yes or no a day), else no reason is shown and it asks. It is a pattern, never called a cause. "Something else" keeps a reason away for eight weeks, "That's it" for four.
- **Next.** The next look-back opens on the last change with Did it, Some days, Didn't (`look.did`).

## New chapter (Tom, 2026-11-16; 1.0.98)

The rule is `shared/chapter.js`; `Chapter.from('status')` is the day STATUS counts from.
- **One cut.** `countFrom()` is the LATER of FRESH START (`fresh.from`) and the chapter. Nothing reads `fresh.from` to count with; only the fresh start settings and the offer's own bookkeeping do. `countWhy()` says which set it, `countSay(d)` is the one quiet line ("Counting from Mon, 16 Nov in Comeback. Every day before it is still saved.", or "in this chapter", or ", your fresh start").
- **Cut:** the rank (`adherence`: its letter, %, days logged, week grid columns, training want), the letter run, the Last 28 days counts (`hit/N` over days from the cut, "since 16 Nov" on the card, earlier cells drawn faded with `.pre`), and open to-dos older than the cut fold into one line ("from before this chapter").
- **Kept:** every reading, meal, spend and line, every day view and graph, TDEE and the weight chart (physiology, not adherence), the weight goal's pace (it looks forward from now), Money's totals, A GOOD DAY (weeks 2 to 13, savouring), `daysLoggedAll()` and the sheet export summary.
- **The offer:** never asked when the cut is after the last day touched, or a chapter started after it. START FRESH TODAY hides when the cut is already today; with a chapter later than the fresh start, Fresh start's note says the chapter's line instead, so COUNT EVERY DAY AGAIN does not look broken.
- `shared/grade.js` needed nothing: it grades one day.

## Rule, Tom, 2026-10-02

**On a wide window, lay things out side by side; never fold text.** Said on a 5120x1440 screen where the home screen gives STATUS a 2560-wide frame: "minimize the need for scrolling", yes to "apps use the width", no to hiding anything behind "show more". The phone layout does not change for any of it.

## Live rules, one line each

From the build stories 1.0.66 to 1.0.136, moved to `HISTORY.md` on 2026-12-29. The number is the version whose story says why; read that story before changing the thing.

**Food table**
- At least 5 rows and always one blank, a new one the moment he types in the last (1.0.66, 1.0.72). A row saves once, when he leaves it; a name and a number make a meal, a name alone is a guess (1.0.109), anything else a dashed draft.
- `draw()` waits while the caret is in `.fgrid` (`foodBusy`), so a control on the Food tab redraws itself (1.0.99).
- A row is 53px and stays so (1.0.127). The grey line stays (1.0.69): how much under the name, said once (`mealMarks`), the time at the right end (`mealWhen`) (1.0.128).
- Totals card: no title, no Calories bar, the macros side by side (1.0.68). Log food is an outline button (1.0.69).
- Blank calories are worked out 4/4/9 from the macros and marked `kx`; a typed figure clears it (1.0.66, 1.0.126).
- One full editor for every meal, `oneOffEditor`; it merges, and a blank box takes off only its own figure (1.0.87, 1.0.126).
- A food is By weight or Per unit (`base.wt`, grams in one). A meal freezes `gr` and `gu`; read grams through `mealGrams` (1.0.126).
- Log food opens on the food's star (`def`), else what was logged last (`lastMult`); bullets, typed names and the guess prompt take `foodDefault` (1.0.131).
- To hit starts at what is left today and shows no How sure (1.0.130). Hold a saved food to edit or delete it (1.0.129).
- `saveBar` ignores a second press within 700ms, so one press is one save (1.0.84). A food's id is its row key (1.0.96).

**Food from bullets, and guesses**
- `jfScan` logs saved foods only, only when eaten ("took" counts, 1.0.115), never beside a hand log of the same food within 3 hours either way (1.0.116), and never brings back one he deleted (1.0.90).
- Guesses run on the PC only, in the native strip, or in STATUS.exe where there is none (`guessHere`); what is asked and written is `shared/food.js` (1.0.143). They show pink (`--guess`) and lean high; a number he types makes the figures his (`guessDrop`) (1.0.109, 1.0.111).
- A food photo stays under `SHOT_MAX` so live sync can carry it (1.0.114).
- The water model (`WM`) and the guess factor switch themselves on only once the rows support them. Never write a person's own figures here; this repo is public (1.0.112, 1.0.113).

**Weight** (Tom, 2026-12-29; 1.0.142: "Any weigh-in that is not entered, just average it between")
- A day with no weigh-in counts in an average as a point on the straight line between the weigh-ins either side: `Dose.fill` in `shared/dose.js`, which HOME's weight cards use too. Weigh-ins more than 14 days apart are not joined, and days after the last weigh-in are left out.
- An estimate is worked out on every draw, never saved, never drawn as a dot, never counted as a weigh-in, and the card says how many there are. A 7-day average still needs three real weigh-ins, so estimates cannot bring a measured TDEE sooner.
- 0 or empty is no weigh-in: `evAdd`, the check, CHECK IN and HOME refuse it, and every reader skips one already stored (`Dose.real`).

**Grades and what counts**
- A grading rule changes in `shared/grade.js`, a dose rule in `shared/dose.js`, never here (1.0.88, 1.0.86). Only a real reading has a delete button or is offered back as a dose.
- A day with TRAIN sets or a session is trained, in every place that shows it (1.0.67).
- A day not fully logged is `day.unmeals` above 0 or `day.tracked` under 100; both write `untracked` through `untrackedFlag`. It never moves a letter (1.0.74, 1.0.93, 1.0.99).
- FRESH START is offered once per lapse, after two empty days, and deletes nothing (1.0.70).
- A rank colour goes on a mark (`--rc`), never on the letter or any words (1.0.80).

**Speed**
- No start screen. The first draw waits for the theme, and the redraw after it for DOMContentLoaded (1.0.71, 1.0.73, 1.0.75). TRAIN's sets are read through `setsOn`, which is empty until the store is in (1.0.73).
- A write drops only the days it touched (`tdHeard`, `KEPT`). Take a type out of `QUIET` the day STATUS starts to show it; a setting goes in `VIEWSET` only if it is display only. Nothing draws while the widget is up (1.0.136).
- **An open reads only the types in `MB_READS`** (top of the file, 1.0.139). A type STATUS or a shared file in it starts reading goes on that list, or on `MB_LATER` if it may show a moment late; never one only another app needs. Tom: every speed-up wore off because each open read every other app's rows.
- **Nothing he types into may wait for `Rec.ready`.** Before asking him to time an open, read `open.status` on his device rows: `d` is when the journal was up, `log` the last ten.

**Journal**
- LOG's day summary is always the first row (the day row's `note`, 1.0.79), hidden by mistake from 2026-12-29 to 2026-12-30 (`Day.line`, `shared/day.js`); Why is the row under it. The week look-back asks Why, then Plan, since 1.0.142, and since 2026-12-30 keeps its answers in `recap.look` only, never in the week's `text`.
- An emptied Start saves `notime: 1` and shows no time (1.0.77). "Tasks in the journal" off hides todos and leaves the rows alone (1.0.121). A todo made in STATUS, its strip or its check carries `here: 'status'` and always shows, switch or fresh start (`Journal.madeInStatus`, 1.0.160; Tom, 2027-01-02), and the button that makes one stays (1.0.161): the switch only hides todos made elsewhere.
- No "no backup in a while" toast (1.0.91).

**Widget**
- Two rows, and it never grows: `deskFitLine` shrinks a long last line (1.0.93, 1.0.123). Each clock digit sits in a `1ch` cell so nothing beside it moves (1.0.92).
- The clock runs only from play or Track, from the line's own time if that is past (`runFrom`); Enter only writes; a new entry or event stops a running line (1.0.76, 1.0.78, 1.0.124).
- The status check button shows only while a check waits behind the red dot (1.0.123). The flow chip's rules are all in `shared/flow.js` (1.0.117).
- The S-rank list is not on the widget; it is STATUS.exe's overlay (`ovDraw`, settings `desk.ov.*`), which clicks pass through (1.0.100, 1.0.101).

**Status check**
- The day's first check goes up the moment he sits down after 3 hours or more away, from 4am on (`deskBack`), and waits for nothing else, live sync included (1.0.81, 1.0.108, 1.0.132). SAVE sets `desk.newday`.
- It asks sleep and weight if not logged, yesterday's steps, yesterday's summary if empty (hidden with `Day.line`) and percent of food tracked, and shows today's `brief` (1.0.76, 1.0.99, 1.0.110).
- A question answered elsewhere leaves an open check unless he has typed in it (`checkShown`) (1.0.108).
- `deskHeld` holds a timed check while he is away or a full-screen app is in front; one he opens himself is never held and restarts the timer (1.0.107, 1.0.134).
- `desk.how` is Whole screen, Red dot or Pop up; the dot stays until the check is answered (1.0.94, 1.0.95).
- One column at every width. Side by side was turned down: "don't change the old regular status check" (1.0.106).

**STATUS.exe**
- No tray icon unless he switches it on (1.0.102, 1.0.103). Settings opens large and centred, never on top (1.0.103, then Settings size).
- The app resizes in one shape, the page always laid out at 390x844 (1.0.105).
- It opens the saved copy at once, and every 20 minutes reloads itself on a newer version if nothing is open or typed (1.0.110).

## Needs from the foundation

Nothing waiting. (Marks floored to 3 to 1 on all four grounds by `skins.js`, 2026-10-22.)

## Day type (1.0.157, 2027-01-01)

Tom: "Status check should ask me what type of day it will be". The first check
after he gets up, on any device, asks it once (`Check.dayType`), out of BLOCK's
days with BLOCK's own already pressed, so SAVE alone answers. It never holds
SAVE back. Three buttons to a row.
If the day's first check went by without it, the next check asks it, still once
(`late` in `Check.morning`; `Check.isNew` says which check is the day's first).
A check before his hours start (`desk.from`) asks it too, and only it.
