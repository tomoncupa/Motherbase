HOME 1.0.172, big task (cards that still would not move)
Changed: on a card with Keep it short, the remove button that shows on hover sits beside the menu, not on the name. A drag can start on it; a press still removes.
Why: Tom still could not move cards on 1.0.170. The button covered the end of the name, and `startMove` refused it.
Know: a line hidden in a card's head takes its `margin-left:auto` with it. Anything new in the head must leave the name free to grab.
