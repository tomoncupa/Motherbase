_review.html, from the TRAIN thread
Changed: the shared checks' frame sits on screen, see-through, instead of far off it.
Why: WebKit drew it 1 frame in 6 seconds and "a ticked row leaves" failed, 293 of 294. The same check passed on its own page.
