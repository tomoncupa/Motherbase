SHARED: reading twelve thousand rows without sorting them each time

Changed: `Rec.all` keeps each type's order and sorts again only after a row comes or goes (`orderOf`, `firstFrom`); `Rec.turn(types)` changes whenever a row of those types does; `Rec.take` is Main Menu's way in for a type's rows; `Mobile.keepScroll` compares each part once, not with every other.
Why: ARC took 14 s to open in Main Menu and TRAIN 8 s on the PC, and this was much of it. Pages in a browser get it too.
Know: a row's date and key still never change under one id. In Main Menu a row's "has this changed" snapshot is made the first time it is written, from the text it came as (`snap`). Checks: _smoke.html, "a list stays in order as rows come, go and come back".
