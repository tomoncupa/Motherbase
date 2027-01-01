TRAIN 1.0.130, small asks
Changed: a setup holds until he changes it, into the next session too. `TRAIN.lastSetup` starts a session on last session's last set, not its first. Fills from last time (`TRAIN.fillSetsOf`) come in the one version that carries, on that version's own numbers. Marking the last set done, in its comment box or by UPDATE, turns the waiting suggestions over as well.
Why: Tom, "Only my last set was seated but unless I update set up then treat all sets after as the same".
Know: sets already done are never rewritten. Copying a whole day still keeps each set's own version. Not tried on the iPhone yet.

Also changed: a typed comment that names a setup sets it (`TRAIN.noteSu`, in the comment box's DONE), and a row no longer says a word both as comment and setup (`TRAIN.sayOnce`).
Why: Tom, "A manual comment must change the setup", on a row reading "Seated · Standing".
Know: every change to one set's setup goes through `TRAIN.setupFollows`. `versionChanged` takes `{key, su}` for a change made on one set.
