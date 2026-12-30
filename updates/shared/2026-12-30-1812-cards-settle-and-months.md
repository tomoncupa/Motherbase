shared/cards.js, the native big task
Changed: `Cards.settle(list, cols, first, tall)` came from index.html. LOG CALENDAR's title is written from a list of month names.
Why: the native board uses both. Jint writes a long date as "December, 2026".
Know: a date or number format in a shared rule must not lean on the browser's own wording; Jint's differs.
