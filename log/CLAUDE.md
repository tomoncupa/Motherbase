# LOG

The journal module. The last few weeks of bullets, set inside the year around
them.

This brief governs `log/` only. It obeys the master brief at the repo root and
may add rules but never contradict them. Where the two disagree, the root wins
and this file is the bug.

**A desktop app, and in the client build since 2026-09-14.** Tom: *"LOG and
QUESTS are for clients as well."* On the home screen since 2026-09-13.

**It started life as YEAR**, from a build prompt written in Claude chat for
React and Vite. Tom, 2026-09-13: *"don't let it override design settings we've
established."* So colours are theme tokens, not its hex codes; there is no
localStorage blob; the header and buttons are the suite's. Renamed LOG the
same day, when it became the view over STATUS's journal: STATUS's
`NOTE_KINDS` had already been routing entries, events and ideas "to LOG, the
journal module" before this app existed.

**What it says and writes is `shared/log.js`** (`LogBook`, since LOG 1.0.57):
which day a line stands on, the views, columns, dates, summaries, contexts and
saves. Main Menu.exe asks the same file, so a rule changes there, never in the
page or in C#. This page draws.

**On a phone it is a view of its own** (since LOG 1.0.43), below, "The phone".

---

## The phone

Tom, 2026-12-29: *"we definitely need a separate view. Not just a resized one
between desktop and PC."* Under `PHONE_MQ` (narrower than 700px, or a phone
held sideways) the PHONE block at the end of `index.html` draws `#ph`, and the
desktop's header and page are off the screen and never drawn. Widening the
window starts the desktop. The desktop views get no phone-width fixes.

- **Day**: the days slide along the top, a swipe turns one, the day's contexts,
  what he trained, its lines, the figures and text columns he has switched on.
- **Week**: the past weeks down one page, newest first, by his week groups with
  what he wrote about each; a run of three or more days with no lines is one row.
- **Month**: up to four dots a day for its lines, a bar for each context, the
  pressed day's lines under it.
- **Year** (LOG 1.0.50): every week's summary, a month a block, newest first; a press
  writes. The header has the year, since the months name themselves.
- **One box at the bottom** writes to the day on screen (today, on Week and Year). It is
  never redrawn, so a sync cannot wipe a half-typed line. It starts as an Entry.
  A day to come takes any bullet (Tom, 2026-12-31: "let me put bullets on
  future dates"), starting as an Event, `cal: 1`, a todo written today and due
  then, as CAL does.

**How it is drawn** (LOG 1.0.45). Tom, 2026-12-29: *"take into account actual
user interface practices ... The kerning, the spacing, the relevance, the
value, the weight. The user joy, convenience, all that"*, and Apple's Human
Interface Guidelines are the standard. Keep these:

- His words are the biggest plain text (18px; 16 on Weeks). Headings are 20px
  and bold, everything about a line (its time, its priority, Day 7 of 8) is
  14px and muted. Gold on a time means planned; written-at times are muted.
- One text column: mark, gap, words, 44px in. Rules between rows start there.
- Say it once. The header names the month, the strip the day. The line's mark
  carries the priority's colour, so its P1 has no box.
- A tab keeps its place when he leaves it and comes back; a new day starts at
  the top. Pressing the tab he is on goes to the top (Day: to today).
- What is done to a whole list is behind its three dots. The write box's hint is
  only the day the line goes to ("Today"); the plus beside it says
  add, and the full name is in the aria-label.
- The month turns by arrows or a sideways swipe on its grid.
- Motion is the shared layer's job, not this block's.

It keeps no rules of its own: `indexJournal`, `bulletHTML`, `noteDialog`,
`lineMenu`, `Journal.add` and the list functions are the desktop's. Every kind
shows, by time; the desktop's filters are per desktop view. Claude's choices,
not Tom's: the four screens, opening on Day, the box at the bottom.

---

## FUNCTION, in one sentence

**It shows your STATUS entries en masse, over weeks and months, so you can
see whether you kept going.**

Tom, 2026-09-14: *"LOG is like a way to view my STATUS entries en masse."*
STATUS records one day at a time; LOG lays the days side by side: the
bullets, the day's line, and every measure STATUS tracks as a column.

Tom, 2026-09-13: *"it's really meant to focus more on the past 3-8 weeks for
the most part ... it's to increase personal continuity and accountability."*

The year is context, not the subject. A quiet fortnight or a good run should be
visible without reading anything.

## Never

- **A second journal.** A bullet is a `note` row whoever writes it. A line
  written in LOG and a line written in STATUS are the same kind of row, visible
  in both and on the home screen's day log.
- **A planner, outside Calendar.** The future is not a record, and every view
  but Calendar ends at today. CAL takes a day to come: an open todo (its
  `due`), an event, an entry or an idea (its own date), or a context. Only a
  done todo is refused (2026-12-31).
- **A scoreboard.** No streaks, no scores, no "you did X so Y went up". Root
  brief, psychology section: state the behaviour, show the number, let him join
  them. An empty day is simply empty, never a warning.

---

## What shows, what counts, and on which day

**LOG shows no number of bullets, in any view** (LOG 1.0.48). Tom, 2026-12-30:
*"Hide the number of bullets part it's not actually that useful of a viwe."*
Weeks, months, quarters and years show their name and his summary only, and
Month, Quarter and Year have no kind switches, since those only chose what was
counted. This replaces the counts he asked for on 2026-09-13. A post is still
an ordinary bullet, and the filter panel decides which kinds show.

The day rules are STATUS's (`notes()` in `status/index.html`), so a day never
reads one way there and another here:

| Kind | Mark | Shows on | Counts |
|---|---|---|---|
| entry (and the old `para`) | `·` | the day it is written on | yes |
| event | `–` | the day it is written on | yes |
| idea | `!` | the day it is written on | yes |
| todo, ticked | `×` | the day it was ticked, `doneOn` | yes |
| todo, open | a box you can tick | the day it was written | **no**. Shown so a todo added in LOG does not vanish; an intention is not a thing that happened |

Cancelled lines show nowhere.

**The summary** next to each date is the `note` field of STATUS's `day` row,
which nothing else in the suite writes any more. It is merged in, so the
row's `rest` flag survives. STATUS already counts a day with a note as a day
you turned up for.

**Week and month summaries** are LOG's own `recap` rows, key `week` or
`month`, dated on the period's first day. Tom, 2026-09-13: day summaries
visible zoomed out, "same idea for weeks and months". Written by clicking the
week or month block, shown under its name with as many lines as the block
has room for.

**The day graph** is read from STATUS and never written. Mood and energy are
STATUS's scale fields: each reading is a dot placed by the time of day it was
logged, joined into a line, scaled 1 to the field's top. Caffeine is STATUS's
own half-life model (`Measure.decay`, shared): every dose, typed or read off a
meal's label, decays at the field's half-life and the line is what is still
in you, sampled every 15 minutes, doses from the day before included. Its
scale tops out at 400mg, the daily ceiling the US FDA and the EU's food safety
authority give for healthy adults, and stretches past that on a day that goes
higher. No caffeine field with a half-life in STATUS, no caffeine line.

**Where a day's graph starts.** Tom, 2026-09-13: *"Check weight, bullets, or
sleep - whatever came first, use that as the start of the day for the
graphs."* The left edge is the earliest weigh-in, sleep entry or bullet that
day (whatever the filter shows), the right edge is midnight, and a day with
none of those starts at midnight. It always spans at least six hours, so a day
whose first line was at 11pm is not a graph one hour wide. Readings logged
before the start are not drawn. Mood and energy are drawn fainter than
caffeine, at his request.

**The time** on each bullet follows STATUS's row: the time typed into the line;
a ticked todo's Done time; an open todo's start, or "by" its Done time; and for
anything else with no time of its own, when it was written, drawn quieter.

## Ownership, and writing

LOG owns **two row types** (and `qlist`, `qitem` and `period` below): `recap`, what he wrote about a week, month,
quarter or year, and `cell`, one day's entry in one of LOG's own text columns
("What got done today"), kept apart from `day.note` on purpose. It also reads
and writes `note` and the `note` field of `day`, whose shapes STATUS owns,
under the root brief's many-writers rule:

- **A new line** is STATUS's `addNote` payload, field for field.
- **An edit, a tick or a delete re-reads the row and merges into it.** STATUS
  keeps fields LOG never shows (`byWas`, `ord`, whatever it adds next), and a
  rebuilt row would drop them. Checked by seeding a field LOG does not know and
  editing the line.
- **After every write LOG runs STATUS's `publishNotes`**, so the home screen's
  journal counters and DAY LOG see a line written here.

The time parser, the clock labels, the kinds and the two publish steps are
**`shared/journal.js`** since 2026-09-14, the one copy STATUS, QUESTS and the
home screen read too. LOG's names for them are one-line pointers. The caffeine
half-life sum and the rule for a day's one number are **`shared/measure.js`**
since 2026-09-16, so LOG, STATUS and the home screen cannot answer
differently. LOG still gathers the readings itself, because the calendar draws
a year at a time off its own indexes and going back to the store per day per
column would be slow; what is shared is the rule, not the reading.

**Lists are gone from LOG since 1.0.50** (Tom, 2026-12-30: *"Log remove lists"*;
he had never made one). No screen draws them; both types stay declared and
registered so any row already written stays in backups and the sheet. They were: `qlist`, one quick list
(key its id, undated, `{name, ord, made}`), and `qitem`, one item on one
(key `<list id>|<item id>`, undated, `{text, done, doneAt, ord, t}`). One
row per item, so a tick on one device and an add on another both survive.
Every change after the first write is a `Rec.patch`. They are tied to no
day, so a list item is never a bullet, never counted and never on a date.

The store's ownership warning is per page: it only fires in an app that has
declared the type it is being written against. STATUS declares `note`; LOG
declares only `recap`, `cell`, `qlist`, `qitem` and `period`, so LOG never sees that warning. The merge
rule above is the discipline, not the warning.

The backup registers `note`, `day`, `recap`, `cell`, `qlist`, `qitem` and `period`, or a restore of LOG
would restore nothing.

Every other STATUS figure in the day columns (each measure, Calories, Protein,
Spent) is read and never written.

---

## Decisions, and who made them

| Decision | Set |
|---|---|
| The wheel zooms, toward the pointer, like a map. A drag moves. | Tom, 2026-09-13 |
| One continuous timeline. December sits on January. | Tom, 2026-09-13 |
| Opens with today on the bottom edge and up to 42 days above it. | Tom, 2026-09-13 |
| Halves and quarters removed. Months, weeks, days. The year is written on January. | Tom, 2026-09-13 |
| Months and weeks show only when zoomed out. Once a day is readable they and the headings step aside. | Tom, 2026-09-13 |
| Entries are bullets from STATUS's journal, all four kinds count, and there is no separate posted count. | Tom, 2026-09-13 |
| One line per bullet. | Tom, 2026-09-13 |
| A filter bar at the top: which kinds show, and how a day is sorted (by time, as arranged, newest first). Both remembered. | Tom, 2026-09-13 |
| Every bullet shows its time. | Tom, 2026-09-13 |
| Week groups are 1–7, 8–14, 15–21, 22–28, and the rest of the month (29 to the end) as its own small group. Not Monday weeks. | Tom, 2026-09-13 |
| A summary text field next to each date. | Tom, 2026-09-13 |
| Behind each day, a mood line and an energy line placed by the time of each reading, and caffeine. | Tom, 2026-09-13 |
| Caffeine is drawn as what is still in you through the day, with a dot per dose, not as a new way to log it. STATUS already logs it. | Claude, 2026-09-13 |
| The summary looks like text until pointed at or typed in; the word "Summary" shows only on today, the row under the pointer and the box in use. Enter saves, Escape puts it back. None on future days. A redraw waits while a summary is being typed. | Claude, 2026-09-13 |
| Graph dots show their time and value on hover. Lines are faint, behind the summary and bullets, midnight to midnight. A Graph group in the filter bar turns each line on or off, with a colour swatch beside each word as the legend. | Claude, 2026-09-13 |
| Zoomed in, a day is at least `dayHeight` tall and grows to fit its bullets. Only possible because months and weeks have stepped aside by then, so nothing has to line up with it. | Claude, 2026-09-13 |
| The opening zoom is the largest at which the last 42 days fit, but never less than readable. On a busy stretch it shows fewer days rather than hiding the bullets. | Claude, 2026-09-13 |
| The time leads each bullet, in its own right-aligned column. STATUS puts it after the words; LOG is read down the clock. | Claude, 2026-09-13 |
| Adding: ADD in the header for today, a click on any readable past or present day, or its right-click menu. Enter adds and keeps the box open for the next line, an empty Enter closes. In LOG every kind is one line, so there is no prose exception. | Claude, 2026-09-13 |
| Editing puts the time back into the words ("Trained legs 7:30am 1h30"), so saving without touching it keeps it. | Claude, 2026-09-13 |
| Ticking a todo in LOG marks it done today, whichever day it was written on. | Claude, 2026-09-13 |
| With months and weeks aside, the day column carries them: a line at each Monday, a stronger line at each 1st, and the label names the month on the 1st and the year on 1 January. | Claude, 2026-09-13 |
| TODAY and WHOLE YEAR buttons, so zoom is reachable without knowing the wheel does it (DOCTRINE law 6). Text, because `shared/icons.js` has no zoom drawing. | Claude, 2026-09-13 |
| Weeks are labelled by their dates, `5–11`, never by week number. | Claude, 2026-09-13 |
| On the home screen. | Tom, 2026-09-13 |
| Day summaries visible zoomed out, and written summaries for weeks and months too. | Tom, 2026-09-13 |
| Mood, energy and caffeine are switches, like the bullet kinds. | Tom, 2026-09-13 |
| Bullets sit below the date and summary, not in a column beside them. | Tom, 2026-09-13 |
| Mood and energy more transparent. | Tom, 2026-09-13 |
| A day's graph starts at its first weigh-in, sleep entry or bullet. | Tom, 2026-09-13 |
| Three zooms: far (months and weeks with counts and summaries, days as texture), small (the same, plus each day's date and summary on one line), near (the journal). | Claude, 2026-09-13 |
| Every filter is a labelled switch in one Show row, bullet kinds then graph lines, then Sort. Supersedes the chips. | Claude, 2026-09-13 |
| The day's words start in one left edge: the date column is `--s-8` wide and the time column `--s-7`, so the summary and every bullet's words line up. Lines capped at 80 characters. A day with bullets gets more space above and below than between its own lines. Supersedes the time-first column layout. | Claude, 2026-09-13 |
| Months and weeks columns are between `--s-10` and twice that, 15% of the window between, so a summary is readable. | Claude, 2026-09-13 |
| Zoom is seven steps, nothing between: Day, 2 Days, 3 Days, Week, Weeks, Month, Quarter. Supersedes the free zoom. | Tom, 2026-09-13 |
| Clicking a box opens it; clicking its name, dates or count opens its summary. For days, weeks and months alike. Supersedes "clicking a day adds a bullet". | Tom, 2026-09-13 |
| A step is how many days fill the screen: Weeks is 2 weeks, Month 31 days, Quarter 92, so the longest month and quarter fit whole. A wheel notch is one step, toward the pointer. A strip of the seven in the header shows the step and is the way to it without the wheel. WHOLE YEAR is gone; Quarter is the furthest out. | Claude, 2026-09-13 |
| Opens at Month, today on the bottom edge: the step nearest the three to eight weeks the app is for. Supersedes the 42-day opening. | Claude, 2026-09-13 |
| Opening a week group goes to Week, or to 2 or 3 Days for the short groups at the end of a month; a day to Day; a month to Month. The box's first day goes to the top. | Claude, 2026-09-13 |
| ADD writes to today, or to the open day when the step is Day. A bullet can also be added from any day's right-click menu. | Claude, 2026-09-13 |
| The written summary on a week or month block also opens its summary box, and the name, count and summary underline under the pointer. | Claude, 2026-09-13 |
| Days and entries clearly different: a day is a heading band on its own surface, date large in the display face, summary beside it; bullets sit below on the page colour, indented, in the reading face. | Tom asked, Claude designed, 2026-09-13 |
| Text sized for a PC: bullets and summaries at `--f-4`, dates at `--f-5`, side-column names at `--f-4`. | Tom, 2026-09-13 |
| A Year view after Quarter. | Tom, 2026-09-13 |
| Clicking the view that is already on flips the days between oldest first and newest first. A "Newest day first" switch in the bar shows and sets the same thing. Newest first puts today at the top. | Tom asked, Claude added the switch, 2026-09-13 |
| A day is never cut off and never has to be opened to be read: a busy day grows. Supersedes exact day heights. Each view snaps to start on a whole day. | Tom, 2026-09-13 |
| Notebook view: the view's days across a left and right page, like a bullet journal notebook, spreads one under another, each at least a screen tall. 2 Days is always a notebook; Day, 3 Days, Week and Weeks follow a Notebook switch, shown only on those views. Day puts the day on the left page. Week is one week group per spread; Weeks is two (1–14, 15–28, then the rest). | Tom, 2026-09-13 |
| Side columns are every unit bigger than the view: Week and Weeks show weeks; Month months and weeks; Quarter quarters and months; Year the year, quarters and months. None in the notebook. Quarter and year blocks have summaries too. | Tom, 2026-09-13 |
| A side block is placed from where its first and last day actually are on the page, so it lines up with days of any height, in either order. | Claude, 2026-09-13 |
| Side column widths drag from the heading's right edge like a spreadsheet, and a double-click puts one back. Remembered per column. | Tom, 2026-09-13 |
| TODAY goes to today and never changes the view. In Day it shows today's day. | Tom, 2026-09-13 |
| The word "Summary" appears nowhere on screen. | Tom, 2026-09-13 |
| Month names in full. Week groups read "Week 1: 1–7". | Tom, 2026-09-13 |
| The wheel scrolls. Mouse 4 zooms in one view and Mouse 5 out, toward the pointer, with the browser's Back and Forward stopped. A held left or right button drags the page. Supersedes the wheel zoom. | Tom, 2026-09-13 |
| A left-button hold no longer opens a menu, because holding is panning. A right click without a drag still does; a right drag swallows its menu. | Claude, 2026-09-13 |
| Snap: when a scroll or drag stops within a fifth of the screen of an edge, the view glides onto it. The edge is a day in Day to Weeks and in the notebook, a week in Month, a month in Quarter, a quarter in Year. | Tom asked, Claude chose the edges, 2026-09-13 |
| Everything a day or a block says starts at one left edge: dates take the width of the widest date, measured; block name, count and writing are each on their own line. Day labels no longer carry the month; a month heading sits above the first day of each month. | Tom, 2026-09-13 |
| The timeline runs from the first record (the earliest dated journal line, day, measurement or meal) to today. Nothing before or after. A start date can be set in Settings. | Tom, 2026-09-13 |
| Settings has a LOG tab: which view it opens on, when the timeline starts, text size (Normal, Large, Larger), the filter bar on or off, the caffeine scale top, and a column width reset. | Tom asked, Claude chose the settings, 2026-09-13 |
| Side blocks alternate between two surfaces, bigger units take the stronger line, there is room inside, and the count is quieter than the name. | Claude, 2026-09-13 |
| Clicking a name (a date, a week, a month, a quarter, a year, or a month heading) opens it. Clicking the space beside or below it is for writing about it: a day's line takes the cursor, anything bigger opens a box. Supersedes the previous click rule. | Tom, 2026-09-13 |
| Mood, energy and caffeine switches live in Settings (Day graph), not the filter bar. | Tom, 2026-09-13 |
| Day columns beside the days: "What got done today" (a text box per day, stored as a `cell` row, separate from the day's line), and the day's average Mood and Energy from STATUS. Renamable, resizable, and in his order: drag a heading sideways, or right-click Move left/right. The Days column moves too but cannot be hidden. | Tom, 2026-09-13 |
| Right-click a column heading to hide or show columns, like Windows Explorer. Side columns are hidden per view (Quarters in Year, say); day columns everywhere. The same switches are in Settings, so the right click is a shortcut, not the only way. | Tom asked, Claude chose per-view for side columns, 2026-09-13 |
| Right-click the view strip to choose which views are offered. The mouse side buttons skip hidden views, opening a box lands on the nearest offered view, and one view always stays. Also in Settings. | Tom, 2026-09-13 |
| Blank space on a day adds a bullet. Blank space on a bigger block still opens the box to write about it. Supersedes blank-space-writes for days. | Tom, 2026-09-13 |
| A new bullet always starts as an Entry; the last kind used is no longer remembered. | Tom, 2026-09-13 |
| In the notebook, a day's other columns sit under its bullets, each with its name, and an empty mood or energy is not shown. | Claude, 2026-09-13 |
| The column headings are always drawn on the timeline, because the day columns have names even in views without side columns. | Claude, 2026-09-13 |
| Every STATUS measure is a day column, read off STATUS's field list, so a measure added in STATUS appears here unasked; plus Calories and Protein from meals and Spent from purchases. Each day's figure follows STATUS's own rule (last, average or total, food-label amounts included) and its tile's formatting. Supersedes the separate mood and energy averages. | Tom, 2026-09-14 |
| What got done, Mood and Energy show until hidden; every other column starts hidden and is shown by right-clicking a heading or in Settings. Earlier mood and energy settings carry over. | Tom asked to see them sometimes, Claude chose the defaults, 2026-09-14 |
| Mouse 4 zooms out and Mouse 5 zooms in. Supersedes the reverse. | Tom, 2026-09-14 |
| A day's name is built in Settings from parts: year, month number (M9), week of year, day of week, day of year, weekday, date, month, with "Out of" adding totals. Always in that order, numbers first, joined with commas: "2026, M9, Week 37, Day 256". Default stays "Sun 13". A preview shows today's name. | Tom, 2026-09-14 |
| Weeks of the year count from January 1 in sevens by default, matching his month week groups; Settings switches to ISO weeks (Monday start). Either way a 365-day year has 53 weeks, so the total reads 53, not 52. | Claude, 2026-09-14 |
| The column right click is only about the column clicked: Hide column, Rename, and "Show or hide columns", which opens one box of switches. Move left and right are gone; moving is the heading drag, which now fades the heading, carries a copy under the pointer and shows a bar where it will land. Supersedes the long menu. | Tom, 2026-09-14 |
| Changing the view never changes the date in focus. One focused date, moved only by his own scrolling, the arrows, TODAY and opening a box; changing the view, the order or the notebook puts it back at the top. At the far end of the timeline the focus is the last day, so Month on the last four weeks is focused on today. Mouse 4 and 5 no longer zoom toward the pointer. | Tom, 2026-09-14 |
| The arrows step through dates, not years: Day, 2 Days and 3 Days by that many days, Week by a week group, Weeks by two (1–14, 15–28, the rest), Month, Quarter and Year by one. Between them, what is in focus, as a date range or a month, quarter or year. | Tom asked, Claude chose the steps, 2026-09-14 |
| The notebook is one stream of days read down the left page and on down the right, so a day leaving the top of the right page shows up at the bottom of the left. Scrolls and snaps to days like the timeline. A day is at least its share of both pages: Day fills the spread, 2 Days a page each. Supersedes spreads of fixed days. | Tom, 2026-09-14: *"If something leaves the upper right area it shows up in the lower left again"* |
| A bullet is deleted with DELETE in its edit box, by saving it empty, or from its right-click menu. Each has an undo. | Tom reported he could not, Claude added the first two, 2026-09-14 |
| A prettier screen, four changes Tom picked from a mockup. Filters live in a panel under a filter icon beside ADD, with a dot on the icon while any kind is hidden; the Filter bar setting is gone, and "Newest first" and "Newest day first" are renamed "Latest first" (lines in a day) and "Newest day at the top". No grid lines: a line only where a month begins, and in Month, Quarter and Year every other week group sits on a soft surface. Today has an accent bar down its left edge; dates are the size of his line in a softer colour (supersedes dates at `--f-5`); column headings are small plain type. Side blocks show a bare count, and the header names the days on screen rather than repeating the month. SETTINGS is a gear icon so the header fits one row. | Tom asked "is there no better prettier way", picked all four, 2026-09-14 |
| The time rule is the suite's, copied from STATUS: a clock with no am or pm on today is the next time it comes round ("at 8" at 7:55 AM is 8 AM, at 8:01 AM is 8 PM); on any other day 1 to 6 is the afternoon. "at 8" and ranges like "2-4:30" are read at the end of a line. The line's own day decides which, so a bullet added to last Tuesday uses the other-day rule. | Tom, 2026-09-14: *"Make the time rules universal for STATUS, QUEST, and LOG"* |
| A bullet is drawn by `shared/journal.js`, exactly as STATUS draws it: the mark, the words, then the time after them ("7:00pm - 7:31pm" for a todo, no "by"), a done todo's box filled and its words struck through, a cancelled one faded and shown but not counted, a todo on a past day as >. Time order is the start. An open todo with a due date sits on its due day. A todo's menu has Move to tomorrow and Cancel it. Ticking is Journal.tick, so a repeat does a round. Supersedes the time-first column, the × for a done todo, and cancelled lines showing nowhere. | Tom, 2026-09-14: *"I don't want differences"*, STATUS wins |
| A todo with no start sorts by when it was ticked, or when it was written if it is still open. A todo moved or rescheduled to a later day stays as > at the bottom, not counted, on every day it touched and was not done on, from the day it sat on to the day it was moved from, and not on the days it skips before its new date; it is to be done only on its new day. Both rules are `shared/journal.js`, the same in STATUS. | Tom, 2026-09-14 |
| A LIST view, after Day: every day from today back to the first record down the left, newest at the top, each with its day name, its line and its count; the chosen day on the right, drawn by Day's own `dayHTML`, so adding, editing, ticking and the menus are unchanged. The chosen day is `focus`, so it survives a redraw, ADD writes to it and the header arrows move it; Up and Down move it too. A saved list of views gets List added once (`listAdded`). | Tom, 2026-09-22: *"I want a view in LOG that has a list of days on the left side, and a day view open on the right."* |
| Weeks is off the strip, the mouse side buttons, the view menus and Settings. Its code stays: `off: true` on its LEVELS entry, and deleting that puts it back. A saved Opens on of Weeks opens on Week. | Tom, 2026-09-22: *"the week and weeks view dont do much different from each other, I think just remove the weeks view."* |
| On a wide window, lay things out side by side; never fold text behind "show more". | Tom, 2026-10-02, for the 5120x1440 screen |
| Month, Quarter and Year are zoomed out at every window height: they never become the journal (`far: 1` on their LEVELS entries). Month is always 31 days on screen; the bullets are read in Day to Week and in List. | Claude, 2026-10-02 |
| SPLIT, from 2400px wide (1.0.19): the timeline keeps one half and the other half is LOG again as `index.html?pane=1&d=<date>`, always Day, with no logo, view strip, swap, settings or home button. Clicking a date on the timeline shows it in the pane (postMessage `{logDay}`) and the timeline stays put. Both halves share the store, so a line added in either shows in both. Which half is which is the `paneSide` setting (`right` by default), flipped by the swap button in the header, shown only while split. Below 2400 nothing changed. Watched in headless Chromium inside Main Menu at 3840x1000 by clicking: Month 1920 on the left, Day 1920 on the right, a date clicked showed in the pane, swap flipped both and back, a line added in the pane drew in both; at 1920 no pane. | Tom, 2026-10-06: *"LOG can be full dual screen. Regular month view on 1 side, and day view on the other. Let this be adjustable which is which."* |
| The day's line is a column of its own, **Summary**, beside Days; the Days column is the date with the bullets under it. Still `day.note`, Enter saves, Escape puts it back. Shown until hidden, renamable, resizable and movable like any day column; an order saved before it existed gets it straight after Days. In the notebook it sits under the bullets with its name, like the other columns. The heading is the one place the word "Summary" shows, since a column needs a name. LOG 1.0.20. | Tom, 2026-10-18: *"I want the date and the summary of the day to be different columns"* |
| In the notebook (so in Day, the way he has it), every other column is one line straight under the bullets: its name, then its box or figure, the names in one column so every box starts at one edge. What got done and his own columns no longer get a heading line and a block each, and the space a day has to spare goes below them rather than between the bullets and them. The day graph still spans the day under the date band. LOG 1.0.21. | Tom, 2026-10-18: *"In day view, the other columns should all be in line, What got done today and trained should not have their own dedicated columns"* |
| In the notebook the bullets come last: the date band, then a line per column, then the bullets. The day cell is drawn in two halves there (`xd` with the date, `xd xb` with the bullets), the date first whatever the column order; off the notebook nothing changed. LOG 1.0.22. | Tom, 2026-10-18: *"Put the bullets below"* |
| The Day column has a drag handle like every other column. It used to take whatever room was left, never less than `--s-10` twice, with no handle, so it could not be made narrower. Once dragged (`colw.d`, class `dfixed` on the calendar) it is exactly that wide and any room left over sits after the last column; a double-click on its edge gives the old behaviour back. Watched by a real mouse drag in headless Chromium at 2560x1300 with his widths: 256 to 106px, kept over a reload, back to 256 on a double-click. LOG 1.0.23. | Tom, 2026-10-18: *"why am I unable to shorten the length of the days column"* |
| Column headings name the unit in the singular: Year, Quarter, Month, Week, Day. LOG 1.0.23. | Tom, 2026-10-18: *"Use singular nouns for the dates"* |
| What got done lists the day's ticked todos (ticked that day, `doneOn`, cancelled left out), one a line in `--text-2`, above his own box, which is unchanged. Read off the journal on every draw, never written, and not affected by the Show panel. Zoomed out the day is one line: the ticks run on, and give way to his words when he typed some. LOG 1.0.25. | Tom, 2026-10-25, picked A after a count of his log: 57 todos ticked on 23 days, the column typed on 12 |
| Trained (any check field whose id starts with train) ticks on a day with a TRAIN session or set, STATUS's own rule. Read, never written. Sets read only once the store is in. Training words in bullets do NOT tick it: of his 30 days with such a bullet, the 6 without TRAIN data were all "hard time going to the gym", an open Train todo or similar. LOG 1.0.25. | Tom, 2026-10-25: *"Fill in the trained column for me"*; 15 of his 34 TRAIN days since 21 Aug read blank |
| Only the days near the screen are drawn: a stretch of whole months around the day in view (whole years in Quarter and Year), three screens of the view each way (one in Year), never under 75 days; scrolling within a screen and a half of either end draws the next stretch with the top day left where it was, and the arrows, TODAY and a box opened outside it draw the stretch around their day first. `FIRST` and `TODAY` are the real ends; `T` is only what is drawn. List still draws every day. The soft surface on every other week group is counted from January 2000 so it stays put. A store write redraws only when it is a type LOG draws from (`DRAWS`) or a `log.` setting; an empty list (a whole re-read) still redraws. LOG 1.0.27. [TESTED] his 10 Nov backup, headless Chromium 2560x1300: open 8.7 s to 1.9 s; Month redraw 692 to 43 ms, Day 459 to 84, 2 Days 941 to 225, Year 321 to 215 ms at 1,410 days, then cut to 679 days (15,483 elements) and not re-timed; elements 30,000-61,000 to 6,000-15,000; a BLOCK tick or another app's setting 0 redraws; Month scrolled back a screen at a time from today to Sep 2025 with no jump. `_review.html` 212/212 WebKit 390, 197/197 Chromium 1280. | Tom, 2026-11-10: *"log can be slow"*. His timeline starts at one line dated 23 Aug 2022, so every view drew all 1,541 days |
| Column widths are per view: `colwv`, `{viewId: {col: px}}`. A view never dragged starts from the old shared `colw`; a double-click resets that view's column; Settings' reset clears both. The pane is Day, so it has Day's widths. LOG 1.0.27. [TESTED] What got done dragged to 422 in Week, Month kept 622. | Tom, 2026-11-10: *"each view should have its own setting for header width"* |
| **2 Days** is two pages side by side, a day on each, older on the left, each drawn as a page (date band, a line per column, then the bullets: `dayHTML(p, true)`); the arrows move two days. **Week** is List limited to the week group: its days down one side, each only its line (name, count, summary), a seventh of the screen each, newest first when Newest day at the top is on; the open day beside them, drawn as a page. Both are list views (`list: true`, plus `pair` or `wk`), so the notebook switch is gone from them. Supersedes 2 Days and Week as notebooks or timelines. LOG 1.0.28. | Tom, 2026-11-10: *"Not everything needs a notebook view. For 2 days I just want to see 2 days side by side. For week I want to see all 7 days on 1 side and the open day on the other"*; *"week should only show its line"*. Month and Year stay one line a day |
| Where a day is drawn as a page (2 Days, Week, the split pane, the notebook) a long bullet wraps; the column table keeps one line a bullet, because a narrow Day column would wrap a letter a line. List rows' summaries wrap. LOG 1.0.28. | Tom's rule: words he wrote are never cut off |
| The split pane is drawn as one page (`ONE_PAGE`), and in split List and Week keep only their days, a pick showing in the pane. The pane frame was 150px tall (a frame with only top and bottom keeps the browser's default height), which is why it showed one line of a day; it has `height:100%` now. LOG 1.0.28. [TESTED] his backup, headless Chromium 2560x1100: Week's row clicked, the pane showed Mon 9's 26 bullets, none cut; 1920x1000 2 Days and Week looked at; review 212/212 WebKit, 197/197 Chromium. Not on his 5120 screen or in Main Menu. | Tom's screenshot, 2026-11-10: *"This is ugly"* |
| Month cleaned up: a hairline between day rows (not where a month line is, not in Quarter or Year); a week block shows no count when it has none; week labels small, plain and faint (`--f-2`, `--text-muted`, .6), since the alternating surfaces mark the weeks; a day's name is a straight column, words on the left edge and the last number on the right in digit slots (`labHTML`, `.mb-dg`); the gap after the side columns is a hairline now. LOG 1.0.29. [TESTED] demo, headless Chromium 1600x900: side scroll 44px to 32px (what is left is the Spent column). | Tom, 2026-12-01: *"not much clarity between lines"*, *"If I choose to show nothing there shouldnt be a zero"*, *"the week designator to be much smaller, almost transparent"*, *"I don't like how the day column creates a wavy line"*, *"empty header space after the left most column"* |
| **Day** is the column layout with one day (`one: true`, no longer a notebook, so the Notebook switch is gone from it): the date band holds the date and the day's line, which wraps and grows (`textarea.sum`); bullets under it; What got done a box of its own on the right; the other columns after it. The Summary column and its heading step aside in Day, and a dragged Day width is ignored there so the band always reaches What got done. No month heading. LOG 1.0.29. [TESTED] demo, Chromium 1600x900: a 140-character line wrapped to two lines in the band and saved on Enter. | Tom, 2026-12-01, a sketch: *"This is what I want the day view to be"* |
| **Week** shows Last 7 days (the default: sevens counted back from today), Sunday start, or Month weeks (the 1–7 groups it used before): `weekFrom`, in the filter panel while on Week and in Settings. The arrows move seven days in the first two. List and Week rows show no bullet count and have a hairline between them; a day drawn as a page has a line between its columns and its bullets. LOG 1.0.29. [TESTED] demo, Chromium: each choice gave 25 Nov–1 Dec, 29 Nov–1 Dec and 1 Dec on 1 Dec; back gave 18–24 Nov. | Tom, 2026-12-01: *"Week View should have an option to either show the last seven days or starting from the last sunday"*, *"the number of bullets isn't that important to me, but everything blends together too much"* |
| Bullets can be grouped (`group`, in the filter panel under Lines in a day): One list, Todos then notes (stacked, a line between), or Side by side (two columns where the page is wide enough, stacked below that). Todos are every todo line, QUESTS's included; notes are entries, events and ideas. Each group has a small name. A day with only one kind draws one list. Two more sorts: By kind (todos, events, entries, ideas, then time) and A to Z. Open todos still come first in every sort. With the Day column dragged narrower, the room left over goes to the last column instead of an empty heading after it (not in Day, where the Day column takes it). The filter panel never passes the screen; a row of choices too long for it scrolls inside itself. LOG 1.0.30. [TESTED] demo, Chromium 1600x900: Month at 120px Day width, last column 1400-1600, no side scroll; Week and Day on 26 Nov, stacked and side by side drawn. | Tom, 2026-12-01: the empty heading after Trained circled; *"more comprehensive bullet organization. Todo and quests together, or grouped vertically or along 2 columns. Sort options too"* |
| The filter panel is per view. It names the view at the top and holds only what changes it: Month, Quarter and Year have no lines, so the kinds are headed Count and there is no Sort or Group; Day and List have no Newest day at the top; Week alone has Last 7 days, Sunday start, Month weeks; 3 Days alone has Notebook. Kinds, sort and grouping are kept per view (`showv`, `sortv`, `groupv`, `{viewId: value}`), falling back to the shared `show`, `sort`, `group`; changing view re-indexes the journal when its kinds or sort differ. The panel measures its own width before it is placed, so it no longer wraps against the right edge. LOG 1.0.31. [TESTED] demo, Chromium 1600x900: the panel read for all seven views; Day set to A to Z, Week stayed By time, Day still A to Z on return. | Tom, 2026-12-01, a screenshot of Month's panel: *"This menu should be different per view, dont be sloppy"* |
| Day fits its window: the table is the window's width (or the half's, when split) and only the Day column gives way, down to `--s-10` twice; every other column keeps its width; Day's bullets wrap. It was max-content wide, so a long bullet held the Day column at 90ch and a wide What got done pushed the last columns past the edge: the page scrolled sideways, cutting the date band's left and the last box's right. LOG 1.0.32. [TESTED] demo, Chromium 3800x900 split, a 280-character bullet and What got done at 900px: page width 2160 in a 1900 half before, 1900 after, columns lined up with their headings. | Tom, 2026-12-03, a screenshot of the split screen: *"Log: Weird cropping"* |
| **Calendar** view, between Week and Month: the focused month as a wall calendar, seven columns (Sunday first, or Monday first in the filter panel, `calFrom`), a week a row, each row at least a sixth of the screen and growing to its busiest day. Each day shows its number, its line (`day.note`) and every bullet the Show panel lets through, drawn by `bulletHTML` and wrapping, never cut. The number opens the day in Day (or in the split pane); a bullet edits; a todo's box ticks; blank space adds a bullet to that day; right click gives Open and Add a bullet. Days outside the month, before the first record or after today are empty squares. Drawn like List (`list: true, grid: true`, id `mc`); the arrows move a month; ADD writes to today; a saved list of views gets Calendar added once (`calAdded`). No Group in its panel. LOG 1.0.33. [TESTED] demo, headless Chromium 1600x900: Dec and Nov drawn, Nov's number 1 opened Day on 1 Nov, no side scroll. | Tom, 2026-12-03: *"it's time we add a calendar view"* |
| **LISTS**, a button in the header: a panel on the right (over the page below 900px wide) holding quick lists tied to no day, `qlist` and `qitem`. NEW LIST starts one with its name box ready; typing an item with no list yet starts one. Enter adds and keeps the caret for the next item; a tick sinks an item to the bottom; clicking its words edits them in place (empty removes it); the X removes it with an undo; CLEAR N TICKED; Delete this list (confirm when it has items, then undo). More than one list shows as tabs with the open count; right click a tab to rename or delete. Open or shut and the open list are settings (`listsOpen`, `listCur`). A box being typed in holds the panel's redraw. LOG 1.0.33. [TESTED] demo, headless Chromium 1600x900 and 390x844: three items typed with Enter between, one ticked, a second list named and filled, kept over a reload. | Tom, 2026-12-03: *"Any way we can start doing some sort of impromptu list in LOG"*; read as a quick list started on the spot, not tied to a day |
| **Calendar, take two.** A cell is cropped, not grown: six (or five) week rows split the screen exactly and a day shows what fits, its line clamped to two lines and each bullet one line ending in "...". It shows the day's line, every line written from the Calendar (`note.cal: 1`: blank space in a day, its right-click Add a bullet, or ADD while on Calendar) and every P1 (`pri: 1`), nothing else. **Priority** on any bullet, QUESTS's field and colours: `pri` 1 to 3, none missing or 0; set in the add and edit box (No priority, P1, P2, P3) or by typing p1 to p3 (p4 is none) as a word of its own, which is taken out of the words; a bullet's right click has Priority... and Put on / Take off the calendar. A prioritised bullet carries a small P1 tag and its mark in red, amber or blue in every view. **Split** with this half on Day: the other half shows the day before, not the same day twice, and follows the arrows. LOG 1.0.34. Supersedes the first Calendar's every bullet, wrapping. [TESTED] demo, headless Chromium: two lines typed into 2 Dec from the calendar, "Gym p1" saved as Gym with pri 1 and cal 1; a P1 todo written elsewhere showed, a plain entry did not; 17 lines on one day cropped to four, the grid exactly the screen; split at 2600 on Day: 3 Dec beside 2 Dec, back arrow 2 Dec beside 1 Dec. | Tom, 2026-12-04: *"Why is twin view showing me the same day"*, *"I want the calender view to really just be kind of cropped. Summary can be shown. I should be able to write bullets from there and its those bullets that show up in that view"*, *"I want to be able to set bullets as prioritized like in quests, then P1 bullets also get shown in calendar view"* |
| **Calendar, take three: Google Calendar.** Tom, 2026-12-29: "very close to Google Calendar. In appearance and functionality", because "everything is equally weighted" and "the color contrast is quite poor". Month, Week and Day (`calMode`, the button beside TODAY, keys M W D); T today, J/N on, K/P back, C to write; the wheel turns the month. Weight: events, P1 and spans are solid, other todos tinted, timed lines plain with a dot, the day line grey. `calInks` works each solid colour and its ink out per theme so words read at 4.5 to 1 (measured in all 25). Press blank space to write in a small box beside it (Event first, "Dentist 3pm" reads the time, a press outside saves, Escape drops); press a line for its details; drag to move, drag a block's foot to change its length, drag across days for a span, drag hours for a timed event; "5 more" lists the day. Every change has an undo, and a move goes through `putLine`, which merges. The filter button opens the side panel (`calSide`, from 1100px wide), whose checks are `show`, `calHide` and `calFrom`. What shows is still take two's rule: `note.cal` and every P1. `calAt` is its date, since `focus` cannot pass today. An event on a day to come is a `note` row dated in the future. | Tom |
| **Timeline** view, between Calendar and Month (`tl`, `list: true, tl: true`): the days left to right along one line, oldest left, today in the middle since 1.0.55 (see the row on days to come), whatever Newest day at the top says. Each day hangs off a tick on the line: its name, its line (`day.note`) and its bullets under it, wrapping, never cut; a day with something on it has a longer tick. Above the line, **spans**: a bar over the days something lasted, named with its length ("Sick 8 days", "Shoulder injury 17 days, still going"), in rows so overlapping spans stack, the name sticking to the left edge while the bar runs off screen. Day width is Read (two `--s-10`, the words), Scan (`--s-7`, the date) or Far (`--s-3`, months of spans at once), in the filter panel or Ctrl and the wheel; a click on a day zoomed out zooms in on it. The wheel moves along the days, Shift and the wheel down a tall day, a held button drags both ways; the arrows move a screen of days. Clicks as Calendar: a date opens Day, a bullet edits, a todo's box ticks, blank space adds a bullet to that day; right click a day for Open, Add a bullet, Start a span here. Its filter panel: Show and Sort, Parts (Day line, Bullets, Spans: `tlParts`), Day width (`tlZoom`), and a switch per span (`tlHide`). Only the days near the screen are drawn, two screens either side. A saved list of views gets Timeline added once (`tlAdded`). LOG 1.0.35. [TESTED] demo, headless Chromium 1920x1000 and 1600x900: two spans drawn and stacked, a drag across the band made Sick 6 to 8 Dec, a todo ticked in place, a blank click added "Felt rough" to 9 Dec, a date opened Day, the arrows and the wheel moved a screen, all three widths looked at. | Tom, 2026-12-11, a sketch: *"a chronological left to right timeline view that also lets me see over how many days i've been sick and such"*, *"let the filter options pick which parts are visible"* |
| The line sits about a third of the way down the timeline: the band above it is at least a third of the view's height (`min-height: calc(var(--sh) / 3)`), spans stack up from the line, and more spans than fit grow the band. LOG 1.0.36. [TESTED] demo, headless Chromium 1920 wide: line at 38% of the window at 1000 tall, 40% at 700, 37% at 1400, with no spans and with four. | Tom, 2026-12-11: *"I want the line some where between 1/4 to 1/2 down the screen"* |
| **Contexts** (Spans until 2026-12-29; Tom: "rename span to contexts"; the code still says span) are LOG's own `period` rows: key its id, undated, `{name, from, to, slot, t}`; `to` empty is still going and drawn to today; `slot` a chart colour slot 1 to 5. Made for any past stretch three ways: drag across the band above the line from one day to another (a press without a drag starts one on that day), NEW SPAN in the header while on Timeline, or a day's right click. The box has the name, From, To, Still going, a colour, and **Find it in the journal**: a word (filled from the name until typed in itself) lists every run of days whose bullets or day line hold a word starting with it, newest first, up to three quiet days inside one run, with its days and lines; a press puts its dates in. A span's click edits it, its right click has Edit, Ended today (when still going), Hide on the timeline and Delete, with an undo. Registered in the backup. | Tom, 2026-12-11: *"How can we backwards integrate the multi date contexts"*; read as making spans for stretches already past, from dates or from the words already written |
| **Trained, in Calendar** (LOG 1.0.42): each day TRAIN has working sets on starts with a dumbbell and the body parts, most sets first (Chest, Back, Legs), quiet because it is not a line he wrote. A press lists the lifts, their groups and sets. `Muscles.trained` in `shared/muscles.js` is the one reader, HOME's LOG CALENDAR asks it too. Sets are loaded only once this view is opened. Trained in the side panel turns it off. | Tom's Todoist: "I want to see what muscle group I trained in calendar view" |
| **Calendar's text grows with the room** (`gridText`): four sizes, the largest one that hides no line and cuts no name the smallest would have shown. | Tom's Todoist: "give it dynamic font adjustment" |
| **List keeps its place.** It scrolls to the open day only when another day is chosen; every save or sync used to throw it back there. | Tom's Todoist: "list view bounces me out of seeing the last date when I scroll" |
| **The ticked todos in What got done are edited where they stand** (LOG 1.0.51): a press puts the caret in the line (`.gl`), Enter or leaving saves its words to that todo by merge, Escape puts them back, emptying it removes the todo with an undo, a right click opens its menu. A press beside or under the lines goes to his own box, never a new bullet. The same on the phone. Sorted by `doneAt`, a "HH:MM" string. Supersedes "never written" above. | Tom, 2026-12-30: *"Clicking this should let me edit what's already on. Instead it's just letting me put in a new entry"* |
| **Whole day** (LOG 1.0.60): the edit box has a switch, "Whole day" on an event, "No time" on the rest (`Journal.wholeSwitch`; HOME's line sheet has it too). On takes the time out of the words; typing one turns it off. Saved as `at`, `dur`, `by` null and `notime: 1` by `Journal.lineTimes`, the one rule for a line's times. Taking a time out of the words does the same, rather than falling back to the clock it was written at, and a line written ahead of its day never shows that clock (`Journal.wroteAt`). Main Menu's own Day and Week box (`Log.cs`) has no switch yet; deleting the time there works. | Tom, 2026-12-31: *"When I click on the my birthday task I should be able to remove the time or denote an event as whole day"* |
| **The day summary always shows** (LOG 1.0.47). Claude hid it everywhere on 2026-12-29, taking "dayline" for the summary. **"The dayline means the graphs charting energy mood caffeine"** (Tom, 2026-12-30), so those lines behind each day are what is hidden (`DAY_GRAPH` in `index.html`, false; its code, setting and every reading stay). `Day.line` in `shared/day.js` is true and stays true. The phone's Day has a Summary box. The rules above about the graph apply only if it comes back. | Tom, 2026-12-30: *"yes, why tf was that removed"* |
| **A week's cell holds only his summary.** The look-back (STATUS) used to copy its answers into `recap.text` as "Why: ... Plan: ...", and the Why was Claude's sentence. They stay in `look`; `Journal.weekText` takes the copy off an older row, and the week's box shows the look-back read only under his words. A row with a `look` is never deleted by emptying the summary. LOG 1.0.47. | Tom, 2026-12-30: *"Thats not really a weekly summary"* |
| **A todo Alice wrote is not his log.** Tagged `alice` from Todoist, it is never in What got done, and one closed after the day it was for is on no day in LOG. STATUS, QUESTS and Todoist keep it. LOG 1.0.47. | Tom, 2026-12-30: *"I might not want this for my log"*; the rule is Claude's |
| **Loud and quiet in Month.** A week is one band, its block and its days on one surface, a strong line where the next begins. His summary is bold and brightest, what he typed under What got done steps back, ticks behind that; weekday names and days with nothing on them are muted. LOG 1.0.47. | Tom, 2026-12-30: *"there's not a long of visual distinction again"*; drawn by Claude |
| **A date box opens a small month** (`dayBox`, LOG 1.0.49): a context's From and To, an event's day on the Calendar, Timeline starts in Settings. A press anywhere on the box opens it, typing still works and the month follows, a pick or Escape closes it. From and To shade the days between, and a From picked past To brings To with it. On a touch screen the phone's own picker opens instead. Since 1.0.52 the calendar itself is the suite's, in `shared/ui.js` (`UI.day`), and `dayBox` only says what a box here adds. Drawn on flatpickr (native picker on a phone, typing kept) and Pikaday (opens on a press, stays on screen). | Tom, 2026-12-30: *"This should open up a convenient mini calendar"* |
| **Why** (the column said What made the difference until 1.0.44): one line a day on why it went the way it did, `why` on STATUS's `day` row. Built by Claude on 2026-12-29 and never written in by Tom. Off in LOG until switched on in Settings, Day columns, since 1.0.47; STATUS still has it under the Day summary. Tom's own "Trained/ Why Not Trained" column is separate and untouched. | Tom, 2026-12-30: *"why is that there? Who put that there?"* |
| **The views are Day, Week, Month, Year** (LOG 1.0.50). List, 2 Days, 3 Days and Quarter are `off: true` on their LEVELS entries, as Weeks is: deleting that puts one back. Calendar and Timeline are `apart`: two buttons right beside the strip (Tom, same day: *"beside the date views, not all the way to the right"*), off the strip and the mouse side buttons; a press on the open one goes back to the view before it. What the strip offers is the setting `strip` (the old `views` was a choice among ten and is not read). Supersedes every earlier row about those views and about LISTS. | Tom, 2026-12-30: *"Views should be Day Week Month Year. Seperate calendar and timeline away from these"* |
| **Year** is a page of its own (`yr`, `yrHTML`): every week group with what he wrote about it, a month a block with the month's own summary beside its weeks, scrolling through the years. The header names only the month at the top, and an arrow turns the whole months on screen. A name opens its week or month, the space beside it writes. A quarter shows only where one was written about. Nothing in it is a day. | Tom, 2026-12-30: *"Year view should show week summaries, it's switcher doesnt need to show the date anymore maybe just The starting month of what's currently visible"* |
| **Timeline has the whole window.** From 2400px wide the other half always held a day, today until another was picked. HIDE DAY / SHOW DAY in the header (`paneOn`, per view) takes that half away or brings it back; Timeline starts without it, every other view with it. Read as what he meant; Timeline itself could always be scrolled off today, and a sync leaves it there. | Tom, 2026-12-30: *"What if I want to see timeline without today visible?"* |
| **Timeline shows days to come, with today in the middle** (LOG 1.0.55). It runs from the first record to a year past today, or to the last day with something on it, five years at most (`tlReach`, `tlEnd`). The focus is the middle day (`tlMid`), so TODAY, the arrows, zoom and a resize all keep the middle; it is the one view besides Calendar whose focus can be past today, and `setLevel` brings it back to today for the others. A press on a day to come adds a todo or an event through Calendar's box (`tlAdd`); its name opens it on Calendar (`tlOpen`). With less history than half a screen, today sits left of the middle. The mark sits under the day's name and the words start 28px in, not 36. | Tom, 2026-12-30: *"move the entries a bit closer to the left so we have more space"*, *"Let it show future dates as well, l want "Today" to show up in the middle"* |
| **Calendar is CAL's now** (LOG 1.0.61). The CALENDAR button, `mb:log/mc` and Timeline's days to come open `cal/` on the date LOG is on; a saved Calendar view opens on Month. The code stays here, unreachable; the rules for a calendar are in `cal/CLAUDE.md` and `shared/cal.js`. Supersedes every row about Calendar above except Whole day. | Tom, 2026-12-31: *"we're just getting the calendar view from log and giving it its own tab"* |
| **Which tasks show** (LOG 1.0.62): Done, None or All, in the header of every view (a tick icon on the phone, one button in a narrow Main Menu window). One pick for every view and device, `log.tasks`, read by `LogBook.tasks`, applied in `LogBook.index` (third argument; CAL passes none and gets everything). Done hides open, forwarded and cancelled todos; None hides them all, What got done's ticked ones too, never his typed words. Nothing is written to a row, and a day says "3 tasks hidden". Todos left the filter panel; a view that had them off reads None. The start is Done here and All in the client build (`TASKS_START`, swapped by `build-client.py`). | Tom, 2026-12-31: "I don't really want to see open tasks or forwarded tasks or sometimes tasks at all , let that be an easy access toggle". The three choices, the starts and the count are Claude's |
| **The end holds** (LOG 1.0.63): the snap never moves him off the last screen, glides to it when it is the nearest place to rest, and a redraw there stays there. | Tom, 2026-12-31: "list view bounces me out of seeing the last date when I scroll" |
| LOG left open past midnight moves to the new day (`rollDay`); a side block's summary is dated on the real first day of its week, month, quarter or year (`p0`), and one saved on a clipped date is still found (`recapRow`); an all-off switch list is saved as `['none']`, since live sync drops an empty one. LOG 1.0.39, the rest of the 2026-10-08 audit. | Claude, 2026-12-29 |

## Found in STATUS, not fixed

Reasoned from the code on 2026-09-13, not watched: **editing a timed entry,
event or idea in STATUS drops its time.** STATUS's line editor fills the box
with the words only, and on save sets `at` to whatever time is typed in the box
or, for anything but a todo, nothing. So correcting "Trained legs" to "Trained
legs hard" wipes the 7:30am. That is STATUS's folder, so a STATUS session
should confirm and fix it. LOG's editor avoids it by putting the time back into
the words.

## The layout rule

Each view is a number of days that fill the screen (Day 1, 2 Days, 3 Days,
Week 7, Weeks 14, Month 31, Quarter 92; Year is a page of its own). That sets `dayHeight`, the
least a day may be. A day grows past it to fit its bullets, so no day is ever
cut off. Side blocks (weeks, months, quarters, the year) are not calculated
from `dayHeight`: each is placed by measuring where its first and last day
actually sit on the page, which is what lets them line up with days of any
height, oldest or newest first. Week groups start on the 1st, 8th, 15th, 22nd
and 29th of every month. Every position the mouse or TODAY needs is read off
the page, not worked out.

## Build steps

Everything planned is built. Two ideas from the first prompt were dropped,
not postponed:

- **Colour by count** (one colour, darker as a day's count rises). Superseded
  once days became readable: the bullets themselves show a busy day, and a
  busy day grows.
- **The right-hand panel** for reading a day. Superseded by bullets that are
  read, added and edited in place, and by the Day view.

Closed, 2026-09-15: `menuAt()` is gone, because `shared/ui.js` fixed the menu it
worked around, and the dock draws LOG as a book.

**Sync reads STATUS and QUESTS.** Tom, 2026-09-15: the GitHub copy of LOG never
showed STATUS's bullets from the phone. Every app pushes into its own tab on
the sheet and a pull read only LOG's, so a LOG opened where STATUS was not open
never got them. `IO.register` now carries `reads`: `note`, `day`, `ev` and
`field` from STATUS's tab and `note` from QUESTS's, downloaded when that app has
pushed since LOG last looked. LOG 1.0.8.

Never watched, only driven from code: a real wheel scroll stopping and
snapping, real Mouse 4 and 5 presses, real mouse clicks on menus, and LOG
against Tom's real data.

## History, moved from the root brief on 2026-09-22

What was built and watched, newest last. Moved here verbatim so the root brief
stays small enough for per-module sessions.

Built 2026-09-13 and tested in the browser. The journal module: a way to view STATUS's entries en masse. One continuous timeline from the first record to today, in eight views from Day to Year; the wheel scrolls, the mouse side buttons change view, a held button drags. Days show the day's line and STATUS's bullets, with a faint mood, energy and caffeine graph behind; beside them, day columns for "What got done today" and every STATUS measure, reorderable, resizable and hideable; beside those, weeks, months, quarters and the year with written summaries. A notebook view lays days out as two-page spreads. Writes `note` and the day's `note` by merging, owns `recap` and `cell`. Never watched with a real mouse or real data. In the client build since 2026-09-14 (Tom: "LOG and QUESTS are for clients as well"). Has its own brief.

**A tall window, 2026-10-02 (LOG 1.0.18).** On the 5120x1440 screen LOG sits
in a frame 2560 wide and 1300 tall, and Month scrolled 5.5 screens of the
demo's 121 days against 3.4 at 1920x1000. Width had nothing to do with it:
1280, 2560 and 3440 wide measured the same at one height. The cause was
height. Whether a day is the journal (bullets under it, growing to fit) was
picked by pixels alone, and 1300 tall gives Month 38px a day, past the
line where a day opens into the journal, so every day with bullets grew and Month showed
nine days rather than 31. Month, Quarter and Year now never take the journal
zoom. Month at 2560x1300: 5.54 screens to 3.56, 31 days on screen; the same
at 1280 and 1720 wide; 1920x1000 unchanged at 3.42; 390x844 unchanged at
2.62, the timeline compared pixel by pixel. Week, List and Quarter
measured the same before and after. In the same change, the What got done
cell in a zoomed-out day is centred in its row; it sat at the top, above
the day's date. The rest is the length of the history: Month is 31 days
a screen, so the demo's 121 days are about four screens at any width, and
fewer would make Month not a month.

1.0.24, 2026-10-22: the day's mood and energy read in every theme. The numbers were drawn in `--data-1` and `--data-3`, and in Craft Day (minecraft2) measured under 2.5 to 1 against 4.5. A chart colour is a line colour, not a word colour (root brief, Known traps): the number is in the text colour now with a 3px line under it in its series colour, the same colour as the faint line across the day; the unit is an inline block so the line stays under the number. Measured in headless Chromium on the demo at 1280x900, all 23 factory themes: failing words 1,775 to 280, words in a chart colour 1,617 to 0; 278 of the 280 are Brick's text token on its red and blue rows (Tom's call), the rest Ragnarok's date and FFVII's ADD. Block 0 to 0. Looked at in Block and Craft Day at 1280 (the columns are off screen at 390). Not seen on the PC.

1.0.26, 2026-11-04: the home screen can open LOG on a day. Its LOG WEEK card sends `{lifeos:1, show:'YYYY-MM-DD'}` through the shell's `goTo`; LOG moves its focus there and outlines that day (and its List row) in the accent until he next touches, scrolls or types, because in Month the last weeks already fit one screen and nothing would visibly move. A style rule, not a class, so a redraw keeps it. The pane's own `{logDay}` is untouched. [TESTED] demo in Chrome, a real press on Fri 30: outlined, cleared on scroll.

## Needs from the foundation

`dayBox` (the small month on a date box) lives in LOG only. The other apps' date
boxes (HOME, STATUS, BLOCK, WEALTH, TRAIN, COACH, CHECK IN) still open the
browser's own from a dark icon; moving it to `shared/ui.js` would give it to all.

(Marks floored to 3 to 1 on all four grounds by `skins.js`, 2026-10-22.)
