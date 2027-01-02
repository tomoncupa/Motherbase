BLOCK 1.0.58, small asks
Changed: a routine put on another day brings its blocks (`fillLane`); routines
empty on every day fold into one line; a block saved twice shows once in the
bin; the starter board is no longer written when the page closes.
Why: Tom got empty routines on a new day and saw Fix bed twice. Starters had
random ids until 2026-08-29, so two sets met in sync.
Know: no saved row is removed. `beforeunload` called `writeRows` past the
`showingDemo` guard, so everyone's first close saved the starters. The small
line on a short block now says the days it really runs.
