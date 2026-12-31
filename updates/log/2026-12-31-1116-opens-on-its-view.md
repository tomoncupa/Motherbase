LOG 1.0.59
Changed: `?show=mc` or `?show=tl` draws that view first. In Main Menu it no longer measures itself again when the theme and fonts answer, unless they changed (`settledIn`).
Why: opening Calendar drew the default view first and measured itself three times.
Know: a new token that changes a line's height goes in `lookKey`.
