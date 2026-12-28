# KITCHEN history

The diary for `kitchen/`. `CLAUDE.md` beside this file holds the rules.

## Watched (2026-09-28, 1.0.0)

In the browser, by clicking the real controls, with seeded rows cleaned up
after: shelf stock against hand arithmetic (a kg buy, pc through a piece
weight, an L buy for a g food listed as not counted), Bought, Count, Used up
with UNDO, Keep at least and To buy, `kskip` both ways, a hand purchase
removed with UNDO, piece weight, new food with blank boxes left off; PLAN at
390 and 1280 wide: add, change amount, tick (the meal matched STATUS's
logMeal field for field, uses went up, stock went down), untick with UNDO,
save and add a saved meal, copy a day, clear, move, a future day with no
tick; GUIDE setup, the three periods, not-known lines, a Short suggestion
into Snacks, detail sheets; Settings TARGETS and MEALS and the version line;
the back gesture. `_review.html` 142 of 142 at desktop and 390 wide.
Not watched: an iPhone. Calories were added to Short today afterwards and
not clicked again.

## SCAN watched (2026-09-30, 1.0.1)

At 390 wide, by pressing ADD FOOD, SCAN, typing and
LOOK UP, against the real Open Food Facts: Nutella (3017620422003) filled
and saved with 8 figures and its code, then scanned again and picked
straight into Bought; a made-up valid code opened NEW FOOD empty with the
code kept and p, c and f left off; a wrong check digit said "Not a
barcode number."; the camera refused in the browser pane fell back to
typing. The camera path was watched with a drawn EAN-13 fed in as the
camera's stream: zxing loaded from `zxing/`, read Coca-Cola 5449000000996
off the video, and NEW FOOD opened per 100 ml. The limit answered busy on
the 15th lookup in a minute (fetch stubbed). **Not watched: a real camera,
and anything on an iPhone.**

## FILL BLANKS and THE FOOD TABLE, the builder's report (2026-10-01, never released)

Written by the screens builder, which was cut off before its work was
committed or reviewed; it sat on branch `kitchen-fill` until 1.0.5 below.
Kept as its report, not as proof. Playwright for Python, headless Chromium at 390 x 844 with touch and at
1280 x 900, and WebKit at 390 x 844, a fresh store each run, by pressing the
controls: 58 of 58 checks against a stand-in table shaped like the contract
(test script only), then 9 of 9 against the real `foodtable.js` and its data.
Open Food Facts stubbed; no real lookup.

- GUIDE, Fibre, "Not known for 6 foods." to its sheet, "Not known for ...
  Fill blanks" to the list: Banana, Cola, Lugaw, Milk with FILL, the two
  meals typed without a food named, none with FILL.
- Lugaw, 1 Bowl: caret in the chooser's search, "lugaw" found nothing,
  "rice" found it; the confirm asked "How many g is 1 Bowl of Lugaw?",
  FILL with the box empty wrote nothing; 300 g filled 8 blanks at x3
  (fibre 1.2 g, folate 291 mcg), its typed 800 mg of sodium and every
  macro untouched, `g: 300` on the entry.
- Milk, 250 mL against per 100 g: asked "How many g is 250 mL of Milk?"
  (never 1 ml = 1 g); 258 g gave calcium 292 mg and fibre 0, a real 0.
- Banana, 100 g, from its sheet on SHELF: "Bananas, raw" first, no question,
  UNDO in the same breath gave back the row exactly; filled again, every
  typed figure byte for byte. Real table: 34 figures, each equal to the
  table's.
- GUIDE after: Fibre "4.3 of 38 g", Lugaw 1.2 g counted through its name
  (the meal has no fid), Banana 3.1 g through its fid; the "Adobo" meal
  (two foods of that name) and a "Banana" meal in servings (the food is in
  g) stayed not known. Sodium read Lugaw's 800 mg and Milk's filled 111 mg
  off meals frozen at 0. Protein's not-known line stayed words.
- REMOVE after fibre was retyped to 3: 30 figures went, fibre 3 stayed,
  `fills` was gone, not `[]`; UNDO gave the row back exactly.
- Picker: hold (a real touch held 700 ms, Chromium) and right-click opened
  Fill blanks over the picker. Rice sack, 1 Kg: x10 with no question.
  Crackers, 1 Pack with a "1 pack (55 g)" serving: x0.55, and said so.
- SCAN: 5449000000996 on Cola refused with "That code is on Cola. Nothing
  was filled."; 3017620422003 filled 7 blanks on a 15 g Choco Spread at
  x0.15 and kept the code.
- FROM THE FOOD TABLE: "kangkong" offered the table's pick for it with
  `for "kangkong"`; one tap opened NEW FOOD named Kangkong; ADD saved
  `src: 'usda'`, every figure as the table has it, and a fills entry, then
  went on to Bought. "banana" put Bananas, raw first. One letter showed no
  group. The data was fetched once, as `foodtable-data.js?v=<STAMP>`, and
  not before a picker opened.
- A table that cannot load: "The food table downloads the first time you
  have signal." in the picker and the chooser, SCAN still offered. No
  `foodtable.js`: no group, the chooser SCAN only. No page errors anywhere.
- `_review.html`: Chromium 142 of 142 at 390 and 1280; WebKit 141 of 142,
  the one known foundation failure in the root brief.

**Not watched:** an iPhone (the keyboard on the chooser and the grams box,
a real long press in Safari), a real camera, a real Open Food Facts answer
for a fill, a food deleted while planned in the fill list.

## FILL BLANKS and THE FOOD TABLE released (2026-10-05, 1.0.5)

Branch `kitchen-fill` back to LF line endings (committed CRLF, so every
line read as changed), main merged in, then every flow pressed again from
scratch by seven testers on their own ports, Playwright for Python, a fresh
store each run, the real `foodtable.js` and data, Open Food Facts stubbed:
SHELF fill (74 checks), the grams question (62), the picker's table group
and NEW FOOD (90), GUIDE's route and the name match (93), SCAN inside a fill
(93), the whole path in WebKit at 390 x 844 touch (126), and a code read.
Each bug then reproduced by a second agent before it was fixed. Nine were
real, all fixed and re-run:

- A food added from the table named its calories and macros in `fills`,
  so REMOVE took the calories off the food. `fills` now names only
  `FILL_KEYS`, and REMOVE skips anything else even on an old record.
- NEW FOOD from the table or a scan: an amount changed from 100 to 50
  halved the figures with no box and left the four boxes per 100 g. The
  boxes now follow the amount while they hold what the source put there;
  another unit empties them (no density guess); a typed box never moves.
- "How many g is 250 mL of Milk?" took "250 ml" as 250 g, and "1 cup" as
  1 g (`UI.amount` gives back the bare number for another kind or an
  unknown word). A bare number or the same kind (0.3 kg) is an answer;
  anything else writes nothing and keeps the box.
- A double click on FILL ran it twice while the sheet faded, and the
  second said "Nothing was blank any more" over the UNDO. One press now.
- The `g` unit chip drew 43.3 px wide with no `mb-tap`; it has one now,
  the hit area measured 44.
- One word that found nothing said "Try fewer words."; it now says
  `Nothing in the food table is called "Lugaw". Try its main ingredient.`
- The fill list named a food that has the figure (Oats, logged in bowls
  with no amount its label reads), where FILL changes nothing. It is now
  its own line: "Has a figure already, but was logged with no amount its
  label can be read against: Oats."
- A table that arrived after `load()` gave up at 30 s left an open picker
  saying "downloads the first time you have signal" (watched: data landed
  at 36 s). Both sheets now repaint when it lands.
- `base.src` was written when nothing from the source was kept (unit
  changed to serving). Only when a source figure was kept now.

Left as they are, as the brief says: REMOVE keeps a barcode the fill wrote
(the code still names the pack); a typed "Banana" meal in servings beside
a Banana food in g is named twice in the not-known line. `_review.html`:
Chromium 142 of 142 at 1280 x 900 and at 390 x 844 touch; WebKit 141 of
142, the known foundation failure.

**Not watched:** an iPhone (the keyboard on the chooser and the grams box,
a real long press in Safari), a real camera, a real Open Food Facts answer.

1.0.8, 2026-10-22: the shelf's LOW and COUNT IT flags read in every theme. They were amber words, 1.3 to 1 in Craft Day (minecraft2) against 4.5. A meaning colour is not a word colour (root brief, Known traps): the word is in the text colour with an amber dot before it. Measured in headless Chromium on the demo at 1280, all 23 factory themes, Shelf: failing words 20 to 8, words in a meaning colour 12 to 0; the 8 left are Brick's text token, Ragnarok's logo and FFVII's ADD FOOD. Block 0 to 0. Looked at in Block and Craft Day at 390. Not seen on the iPhone.

## RECIPES, the USDA mark and drinks watched (2026-10-22, 1.0.9)

Pressed on the demo (`?demo=1`), headless, by tapping in WebKit at iPhone
13 Pro size and clicking in Chromium at 1280x900: PLAN, today's Lunch add,
NEW RECIPE (caret in Name), Makes 4, Cooked weight 1200, three ingredients
through the ingredient picker and the amount sheet (chicken 500 g, rice
600 g, broccoli 300 g), one changed to 200 g and back (1,707 to 1,673 kcal
and back), SAVE, straight to "Part of the batch", 1/4, ADD. The food row:
base 1 batch, kcal 1707, p 179.6, c 187.8, f 21 against the hand sum, and
exactly the keys all three carry (5 of them). Cook a batch from the item's
menu, tick: the meal 426.75 kcal, 44.9 g protein, serve "1/4 batch"; SHELF
"3/4 batch", the chicken's history "Cooked into" 500 g; GUIDE's eaten
calories equal the day's meals. From SHELF's ADD FOOD (Chromium 1280): a
recipe named from the search, its sheet, COOK A BATCH (900 to 400 g of
chicken), two batches planned for tomorrow with one on the shelf adds
exactly one batch (500 g) to the chicken's To buy and the dish is not on
it; broccoli changed elsewhere moved the recipe 927 to 957 kcal while the
eaten meal stayed 463.5; an ingredient with no protein took protein off;
EDIT RECIPE to makes 4 rewrote `serves`; Remove on "Cooked 1 batch" put
the chicken back. The food table: whole milk as 250 ml asked "How many g
is 250 ml?", kcal empty until 258 was typed, then 157 (61 x 2.58); saved
per 250 ml with 34 table figures and `g: 258`; GUIDE marked Calories and 25
other totals USDA, and the row's sheet said why. No page errors in either
engine. Looked at: the recipe sheet and the fraction sheet at 390, the
grams box at 390, GUIDE with the marks at 1280.
Not watched: the iPhone; GUIDE's Fill blanks list for a recipe (it lists
the ingredients); COUNT on a recipe; a recipe on a device still syncing
(the follow skips it by design).

## GROCERIES watched (2026-12-29, 1.0.11)

Headless Chromium, 375x812 (touch), 1920x1080 and 3840x1080, on Tom's own
finished reader files, foods and spends, in a throwaway store. Watched:
the September supermarket receipt (20 lines) finding the spend he had typed
for it three days earlier; Same purchase adding no spend and Log it too
adding one; 10 lines added as new foods and undone; 11 purchases written,
undone, written again; a filed line renamed and undone; a label saved as a
food and undone; three photos of one can answered as one; SKIP ALL, the older
ones, the typed list with the caret kept, Got it and its undo; YES and GONE
on Still there; no scroll on opening or skipping from halfway down; the empty
store. The first build drew each receipt and label whole and put To buy under
13 cards on a phone, so they became rows. `deliver()` in the reader run
against a made-up rows.db: 23 sent once, none twice, a deleted one never sent
again, nothing without a full store. Not watched: a fresh receipt going from
the iPhone camera to the phone's GROCERIES.
