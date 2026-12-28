Foundation, motion and feedback in every app
Changed: `mobile.js` gives every button, tab and switch the press shrink, not
only `.mb-press`; new `motion.js` makes a new tab's screen rise, rows slide to
their places, a tick pop and a failure shake; menus grow from the press; one
app's page fades into the next; Settings gained a Motion switch.
Why: Tom, 2026-12-29: "it still doesn't feel like an app system". 98 of BLOCK's
98 buttons gave no sign of being pressed. Apple's guidelines lead.
Know: nothing to add in an app. `data-still` keeps a thing out, `data-screen`
names a screen it cannot find. New motion goes through `Motion.play`.
