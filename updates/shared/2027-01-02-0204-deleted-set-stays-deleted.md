Foundation, `shared/records.js`
Changed: two ways a deleted set could come back. `moveOut` cleared a set's
fast-half copy by the time it had read earlier, so a delete or edit made while
the log was loading was thrown out (now it looks again first). And a row heard
from another page no longer goes over a newer stored copy (`caughtUp`).
Why: the smoke check "a page that reads sets while it boots has them all" failed
now and then in Safari's engine. The first one was recorded happening there; the
second was found on the way and reproduced in Chromium.
Know: saving is untouched. Three new smoke checks, each watched failing on the
old code. Both rules are in `shared/CLAUDE.md`, above "Pictures".
