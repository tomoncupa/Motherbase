SPEAK.exe, going native (big task)
Changed: the four tray buttons are drawn by Windows (`native/SpeakMini.cs`). The browser starts when they open, and a window of its unseen for ten minutes is closed (`Speak.LetGo`). SPEAK.exe no longer loads the full app at start.
Why: Tom, 2026-12-28: "running like an actual EXE program". SPEAK kept a browser going all day for four buttons.
Know: a button presses the same button in `speak/index.html?widget=1` (`#wid [data-d]`, `#widSub`, `#widSet`), so keep those ids. The first open of the full app in a while is a cold one. Work the page does by itself (the plan, the marks) runs from `Overnight`. `Look`'s kept colours are now one file per program.
