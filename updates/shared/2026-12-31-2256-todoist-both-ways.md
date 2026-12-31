SHARED, QUESTS rules and the Todoist sync
Changed: quests.js gains `look`, `drop`, `dropOn`, `did`, `suggest`, `addSub`, `KEYS`, `menu` and `act`; tasks.js `hand` and `handDay`; todoist.js sends edits and new tasks when `todoist.back` says so.
Why: Tom wants QUESTS and Todoist 1:1.
Know: `Quests.menu(d, k)` and `Quests.act(d, k, id, arg)` are the one list of what can be done to a task. With `todoist.back` unset the sync does what it did before. Three new smoke checks.
