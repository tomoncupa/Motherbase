HOME 1.0.170, big task (cards that would not move)
Changed: a drag that starts on a card's name moves the card; a press still opens its app. A mouse held on a title no longer opens the card menu.
Why: Tom could not change where widgets sit. The name stopped every drag.
Know: `startMove` lifts nothing until the pointer has gone 4px (`liftCard`). Saved boards are untouched.
