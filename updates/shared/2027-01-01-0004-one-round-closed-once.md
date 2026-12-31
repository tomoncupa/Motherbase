shared/todoist.js, one round of a repeat is closed once. No app version changed.
Changed: closing a repeating task in Todoist now carries a uuid made from the task, its date there and the day (`roundId`), so two devices sending the same close count as one.
Why: a page and the STATUS strip closed one monthly task a second apart on 31 December and it skipped January.
Know: Todoist's API runs a repeated uuid once; checked against a stand-in and one new smoke check, not on two real devices at once.
