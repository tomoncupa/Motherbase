sw.js, mobile.js, report.js: every app's open
Changed: catching up to a new version reloads onto the copies sw.js just kept, not `?fresh=1`.
A kept file is asked about 1.5 s after it is handed over (`LATER_MS`). `open.<app>.log` lines
gain two times, code arrived and first paint, and `reload` when it was one.
Why: the iPhone's STATUS opened in 0.9 s, then 1.4 s, nearly all of it before the first paint. A
reopen after a push downloaded every file again: 1.3 s against 0.07 s on a 250 ms connection.
Know: LINKS, UPDATE NOW and Ctrl+R still use `?fresh=1`. That the 1.4 s was such a reopen is
the likely cause, not proved.
