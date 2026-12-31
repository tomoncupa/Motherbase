# CAL

Every date in the suite on one calendar. This brief governs `cal/` only and
obeys the root one.

**What it is.** Tom, 2026-12-31: *"We should have a dedicated Calendar Module,
that works with Block LOG Status and Quests"*, *"In essence we're just getting
the calendar view from log and giving it its own tab"*, and *"it would just be
the most convenient place to find any and everything calendar related"*. It is
never a step he has to do: nothing is entered here that cannot be entered
where it lives, and nothing nags. Called CAL (*"Just call it Cal for short"*).

**It owns no rows.** It draws other apps' and writes them by their own rules:

| Shown | From | Written by |
|---|---|---|
| Summaries, events, todos, entries, ideas | `day.note`, `note` | `shared/log.js`, `shared/journal.js` |
| Contexts | `period` | `LogBook` |
| BLOCK | BLOCK's published plan, `Fit.plan(day)` | `CalBook.moveRoutine`: a `shift` row, that date only, as BLOCK's Plan does |
| Goal dates | QUESTS's `aim` | read only |
| Trained, Training blocks | TRAIN | read only |
| Day grade, Weight, Sleep | STATUS | read only |
| Google Calendar | read live, never kept | read only |

**`shared/cal.js` (`CalBook`) says what stands on a day; this page draws it.**
HOME's CAL card and Main Menu.exe's ask the same file. A new layer is one line
in `LAYERS` plus where it is drawn. No drawing goes in it.

## Rules

- **Summaries, events and contexts to begin with. Everything else is a pick.**
  Except Trained, on to begin with in CAL and not on HOME's card (`own` in
  `LAYERS`; `myOn`, never `on`, answers for CAL). Tom, 2026-12-31: *"I want to
  see what muscle group I trained in calendar view."* On the phone the groups
  stand in the day's own square, three lines at most, the rest in the list.
  Every set is read only after the month is on screen: a read before
  `Rec.ready` makes the first drawing wait for all of them.
- **A day to come takes any bullet**, entries and ideas included (Tom,
  2026-12-31: *"let me put bullets on future dates"*). Only a done todo cannot.
- **Days of the month before and after show what is on them**, muted dates only.
  Tom: *"I should be able to right click the calendar widget and pick what's
  shown on it currently."* A right click (or a hold) opens the picks and they
  stay open while he picks; the press that closes them does nothing else.
  Only what he changed is kept (`cal.show` here, `cfg.show` on each card), so a
  default is never written.
- **His words are never cut.** Text steps down four sizes to fit the month on
  one screen; past the smallest, the week grows and the page scrolls.
- **A context lies across its days**, a row each, as tall as its name needs.
- **BLOCK from far away is a strip**: in Month, each day's routines along its
  foot in the colours he gave them (*"so it's clear when I look at it on a
  calendar from a macro view"*), every day on one scale, with a key. In Week
  and Day a routine stands at its hours and drags to a new start. Colours are
  chosen in BLOCK, never here.
- **BLOCK's plan reaches 13 days ahead**, as far as BLOCK publishes.
- **The day's figures are off until picked.** No counts of lines anywhere.
- Month, Week and Day; keys M W D, T today, J and K, C to write; the wheel
  turns the month. Under 700px it is one month with the picked day under it.

## Where it opens from

HOME's dock and its CAL card; LOG's CALENDAR button (LOG's own Calendar is
off since LOG 1.0.61, its code left in place); Timeline's days to come;
`mb:cal/month`, `mb:cal/<date>`. It has no button in the phone's bottom bar:
a tenth would take each under 44px.

## The logo

Tom, of eight drawn: *"I like 4"*, *"would it be possible to have the number
of the logo change?"* BLOCK's colours along the top, a white page, today's
date (`calArt` in `shared/icons.js`). The number is today's wherever the suite
draws it, Main Menu.exe included. The installed icons (a phone's Home Screen, the taskbar) are
picture files and say 31, because neither lets a web app change them.

## Drawn on

GitHub, 2026-12-31: `sakurastral/calendar-note-view` (a day's note in its
square), `HomefulHobo/linear-calendar-plugin-obsidian` (long stretches as bars
in rows), `zoupuyo-obsidian/obsidian-daily-preview-calendar` (summaries read
in place).

## In Main Menu.exe

The engine draws this page itself (NATIVE.md, Paper). [TESTED] under Wine with
made-up rows: Month, Week and Day, ticks, the right click. Two gaps in the
engine showed here and are fixed in it: `getComputedStyle(x).marginBottom` and
`round(down, a, b)`. Google's sign-in opens the web page.
