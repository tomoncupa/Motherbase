TRAIN 1.0.115, grip, seated or standing as versions of a lift
Changed: the Setup sheet is now Grip, Stance & Setup: ready-made choices, one tap, opened from the exercise's name. Records, last time and fills compare a version only with itself (`TRAIN.verOf`). Merge Into can keep the old name as a version. A new name that is only a version offers the lift it belongs to.
Why: Tom, 2026-12-29: variations were "all over the place" and people were confused by Setup.
Know: `setupLine` is gone. Anything new that compares sets of one lift must ask `TRAIN.verOf`; see Versions in `train/CLAUDE.md`. `prRule` 6 recomputes records once. No old set was changed and none of Tom's lifts were merged. COACH and SHEET still read a lift as one. Not seen on a real iPhone.
