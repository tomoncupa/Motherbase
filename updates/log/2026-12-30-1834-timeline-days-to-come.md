LOG 1.0.55, Reorganise LOG's views
Changed: Timeline runs a year past today, today sits in the middle, and each day's lines start 8px closer to its left edge (`tlReach`, `tlMid`, `tlOpen`, `tlAdd`). A todo on a day to come shows its box, not `>` (`bulletHTML`, so the phone too).
Why: Tom: "move the entries a bit closer to the left so we have more space", "Let it show future dates as well, l want "Today" to show up in the middle".
Know: `focus` can be past today while Timeline is on, and only there; `setLevel` clamps it. An open Calendar box now survives a redraw on Timeline as well as on Calendar.
