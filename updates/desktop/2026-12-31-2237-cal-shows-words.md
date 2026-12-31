HOME 1.0.193, widget audit
Changed: the CAL card shortens the first thing that does not fit instead of dropping it, and the weeks share short room a line at a time (`WIDGETS.logcal.cut` in index.html; `Month`, `Day`, `Short` in desktop/native/Board.cs).
Why: at Tom's size 27 of 35 days read "+1" over an empty square.
Know: Main Menu.exe needs a build for its half. Tried in Chromium and under Wine with real-shaped rows.
