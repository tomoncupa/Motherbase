New shared file `quests.js`, native Windows work
Changed: reading a line, dates, repeats, the todos, views, counts, a row's small line and the side list moved from `quest/index.html` to `shared/quests.js`. The page draws what it answers.
Why: Main Menu.exe is going to draw QUESTS itself, and two copies of the rules would drift.
Know: change those rules in `shared/quests.js`, never in the page. Nothing on screen changed: the HTML of 17 views was byte for byte the same before and after.
