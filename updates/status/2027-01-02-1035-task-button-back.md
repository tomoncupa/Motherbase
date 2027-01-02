STATUS 1.0.161, small asks (and shared/status.js)
Changed: the Journal card's add-a-todo button shows whatever "Tasks in the
journal" says, and the switch's words say it only hides todos made elsewhere.
Why: Tom expected the button back once his own tasks always show.
Know: `StatusBook.journal().tasks` is now always true. The Windows STATUS
(`desktop/native/Status.cs`) asks it for its button, so it needs no new build,
only this file. The strip and the status check write the one kind picked in
settings and never looked at the switch.
