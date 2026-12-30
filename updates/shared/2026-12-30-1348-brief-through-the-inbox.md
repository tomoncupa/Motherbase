Foundation, the morning brief comes in through the inbox
Changed: `tools/backup.html` takes `brief` rows. A brief's key is empty, so
`keyOk` lets that one type in without a key; `inboxOk` wants a date, words, a
todo list and a `t` newer than the brief already there. `gone` never removes
one.
Why: RECEIPTS, opened in Chrome, was the brief's only door, and no brief had
ever reached the store. Tom, 2026-12-30: "fix and retire".
Know: OUTER HEAVEN writes `outerheaven-brief.json` once this is pushed. A
brief let in by RECEIPTS and the same one from the inbox carry the same `t`,
so the second is skipped. Watched in Chromium: first in, older refused, newer
taken, no date, a key or a `gone` refused.
