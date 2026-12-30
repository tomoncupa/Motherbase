HOME 1.0.174, native work
Changed: the eight cards on the 1920 board draw what `shared/cards.js` hands them; nothing looks or behaves differently. HOME no longer runs ELEMENT in a hidden frame: ELEMENT DOSES and DRINKS work the plan out themselves (`Cards.drinks`, under half a millisecond).
Why: the Windows Main Menu is being drawn from the same file.
Know: change what one of these cards SAYS in `shared/cards.js`, how it LOOKS in index.html. `mixFeed` and `mixToStatus` are gone.
