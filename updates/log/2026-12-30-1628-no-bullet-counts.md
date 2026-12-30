LOG 1.0.48, small asks
Changed: the number of bullets is gone from week, month, quarter and year blocks (`aggHTML`'s `.tot`, `counted`, `countOf`), and from the Timeline's hover text. Month, Quarter and Year lost the Count switches in the filter panel, and `shown()` there is always every kind.
Why: Tom: "Hide the number of bullets part it's not actually that useful of a viwe."
Know: a block now has two states, bare or not (`lab-only` is gone), and its summary starts straight under its name, so `M.lab` measures what `M.full` did. No row was touched.
