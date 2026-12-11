# REVIEW (CLAUDE.md)

Governs `review/` only. The root `CLAUDE.md` and `DOCTRINE.md` still apply.

## What it is (2026-12-11)

Tom: *"I want some manner of belief database regarding my fitness practices.
I want to be able to bring up all the studies that support my claims as well
as what might contradict"*, and *"It should also be able to show the
shortcomings of each study."* Named REVIEW by him. Tom only, *"but I'll use
this for presentations"*. *"Desktop only but a mobile version that's not as
in depth."* Who judges a study: *"Claude"*.

The folder is `review/`. Do not confuse it with `_review.html` at the root
(the suite's test page) or `REVIEW.md` (the 2026-09-15 suite review).

## Rows

`belief`, `paper`, `evid`, all undated; the root ownership table has the
shapes. A paper is one row however many beliefs it bears on; `evid`
(`<belief>|<paper>`) is what one study says about one belief, kept off both.

## The starting bank, `bank.js`

`window.MB_REVIEW`: four beliefs, 42 papers and 42 verdicts, Claude's first
pass on 2026-12-11 through Consensus (abstracts only). **It is a base layer,
never written back to.** `layer()` shows the bank under the store: a row with
the same key wins, a tombstone hides it. `put()` writes the whole payload as
shown plus the change (root rule 1); `drop()` writes a bank-only row and
then deletes it, so the deletion travels. The same pattern as CHECK IN's
default fields. To add Claude's next pass, either add to `bank.js` (keys that
are new appear; a key Tom has edited keeps his row) or send rows through the
inbox.

Keys in the bank are `c:<author><year>` because Consensus's free tier gave no
DOI or PMID. Links go to Consensus's page for the paper; the study menu's
Find it on PubMed searches by title. A paper found through FIND STUDIES is
`pmid:` or `doi:`.

## Weighing

`WEIGHT`: meta-analysis (including systematic reviews, umbrella reviews and
overviews) 4, RCT 3, other trial 2, cohort 2, review 1, anything else 1;
`ind: 1` halves it. The bar is the weighted share for, mixed and against; an
unjudged study counts nothing. The screen says the weights in one line. A gap
of 25 points or more between his confidence and the share for says which way
(never what to do about it; root, "never tell him what a behaviour did to a
number").

## Finding studies

Europe PMC's REST search (covers PubMed, free, no key):
`resultType=core`, 25 results, four modes (REVIEWS, TRIALS, NULL RESULTS,
ANYTHING). NULL RESULTS adds "no significant" / "did not" / "no difference";
for a claim like "failure is not needed" a null result supports, so it is
named for what it finds, not "against". **The live call has not been
watched:** this session's network did not allow www.ebi.ac.uk, so the parse
was tested against a stand-in answer shaped like Europe PMC's documented
JSON. Check it on the PC the first time FIND STUDIES runs.

## Claude

CHECK WITH CLAUDE copies a prompt (the belief, every study with its abstract
or finding and its current verdict); PASTE VERDICTS reads lines
`KEY :: +1|0|-1 :: why :: shortcoming; shortcoming :: finding`, a `SUMMARY ::
text :: strong|moderate|mixed|weak|against` line and `MISSING ::` lines
(shown, never written). One Undo for the lot. No API key in a page, the way
ARC's CHECK WITH CLAUDE works. A press on FOR, MIXED or AGAINST is Tom's
(`by: 'tom'`) and Claude's next paste overwrites it only if he pastes it.

## PRESENT

One slide per belief (claim, bar, Claude's read, strongest each way) then one
per judged study, strongest first (finding, verdict, shortcomings).
Arrows, space, page keys or a click on either half; Esc, DONE or back leaves.
Asks for full screen; leaving full screen leaves PRESENT.

## Phone

Under 900px: the list over the belief, studies with shortcomings folded,
no FIND, CLAUDE, PASTE, EDIT or PRESENT (class `desk`). Not checked against
STANDARDS.md beyond the 44px targets that `_review.html` measures.

## Watched (2026-12-11)

Headless Chromium, 1440x900 and 390x844: the bank draws (share for: proximity
36, age 24 with 48 against, protein 69, creatine 86 with 11 against), a FOR press and the confidence slider write rows, the
filter, a stand-in Europe PMC search adds a paper and an unjudged verdict,
the prompt builds, the paste parser reads verdicts, a summary and MISSING and
skips junk, PRESENT moves and leaves, no sideways scroll at 390.
`_review.html` 249 / 249 at 1280. **Not watched:** WebKit, the real Europe
PMC, Claude's real reply, his screens.
