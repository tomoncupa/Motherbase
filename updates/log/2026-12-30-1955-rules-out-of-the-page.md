LOG 1.0.57, big task (native)
Changed: what LOG says and writes moved word for word from `log/index.html` to `shared/log.js` (`LogBook`): the views, columns, day index, date maths, summaries, contexts, the Calendar's days and every save. The page draws from it and looks the same.
Why: Main Menu.exe is going to draw LOG itself and must ask the same rules.
Know: change a rule in `shared/log.js`. `LogBook.at({today, first})` tells it the day; the page calls it where it sets TODAY and FIRST. A save that cannot be made hands back `{error}`. Checked: 51 screens and 47 rows from pressing every box came out identical to 1.0.56.
