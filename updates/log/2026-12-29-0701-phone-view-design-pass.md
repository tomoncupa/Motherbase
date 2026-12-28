LOG 1.0.45, big task (the phone view)
Changed: the phone view's look, all in the PHONE blocks of `log/index.html`:
one type scale, one text column at 44px, the month in the header and the day
only in the strip, week headings that stay at the top, a list menu behind three
dots (`phListMenu`), tabs that keep their scroll place (`phAt`), a sideways
swipe on the month's grid. Desktop views are untouched.
Why: Tom, 2026-12-29, asked for proper spacing, weight and convenience, to
Apple's Human Interface Guidelines.
Know: the rules are in `log/CLAUDE.md`, The phone. The short hints from 1.0.44
are kept. `#phWrite` uses the class `phit` on Lists, not `item`, which themes
style. No motion was added: that belongs to the shared layer.
