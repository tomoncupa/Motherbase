# TICKLE TIMER

A joke timer. The clock says 2:00 and takes 5:00 of real time to reach zero.
Tom, 2026-12-31: "On the screen, it says 2 minutes, but actually it takes 5
minutes to count down. So there's some time dilation happening."

Governs `tickle/` only.

**A guest here, on MATH GAMES's terms** (`mathgames/CLAUDE.md`, "It is not a
Motherbase app"): it loads nothing from `../shared`, stores nothing, is not in
the home dock and not in the client build.

## The stretch

`SHOWN` (120) and `REAL` (300) at the top of the script are the only two numbers.
The stretch grows rather than being a flat 2.5 times, so the first ticks look
true: a shown second lasts 1.0 real seconds at the start and 4.0 at the end.
The clock reads 1:00 about 1:45 in.

- The screen never says it is slow, and nothing ticks aloud: a steady ear would
  hear the drag.
- It is read off `Date.now()`, so a locked phone or hidden tab still ends at 5:00.
- STOP ends it at once, with no question.
