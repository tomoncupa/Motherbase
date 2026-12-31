TRAIN 1.0.127

Changed: `TRAIN.reindex` hands back the index it has while no set, exercise or setting changed (`Rec.turn`), and sorts only a list that is out of order.
Why: opening asked for the same index up to four times over 13,680 sets.
Know: anything new the index reads from another kind of row must be added to the list in `Rec.turn` there, or it goes stale. A client's own kinds are added by the adapter at the top of the file.
