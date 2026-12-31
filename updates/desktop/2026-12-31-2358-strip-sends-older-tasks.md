STATUS strip's Todoist sync (`desktop/native/Chores.cs`, `OWN`). STATUS strip.exe built with it.
Changed: a task typed in QUESTS whose `done` was ever set or changed is sent to Todoist. Until now the strip never read it.
Why: the filter `"done":1%` also matched the time in `ft`, so 9 open tasks Tom asked to copy looked finished and none went.
Know: checked with a hidden copy on copied rows, changes held back: 0 sent before, exactly the 9 after.
