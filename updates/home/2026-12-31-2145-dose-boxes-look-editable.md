HOME 1.0.186, ELEMENT DOSES
Changed: the grams boxes on the Keep it short card always show their edge and fill, and a closed drink lists its powders one a line with the grams in one column. Same in the native card (`Doses`, `DoseRows`, `Dose` in `desktop/native/Board.cs`).
Why: Tom, "the number inputs don't even look like they're editable".
Know: `Cards.doses` now gives `lines` ({text, g}) beside `holds`; both are in use, `holds` for a card too short for the table. Main Menu.exe has to be rebuilt for the native half.
