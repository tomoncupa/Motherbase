STATUS 1.0.160, small asks (and shared/journal.js, shared/status.js)
Changed: a todo made in STATUS, its desktop strip or its status check always
shows in STATUS: with "Tasks in the journal" off, after a fresh start, and when
its words start with "Ask:" or the like, which used to hand it to SPEAK.
Why: Tom: "Tasks I make in status should definitely show up in status
regardless of setting".
Know: `Journal.add` marks it `here: 'status'` when its last argument is
'status'; a line turned into a todo in STATUS's own sheet is marked too. It is
not `src`, which another device's Todoist sync can write over. Plain todos from
19 Dec to 8 Jan have no mark and count as STATUS's. A date still decides the
day: a todo moved to Friday shows on Friday, and No date shows nowhere.
