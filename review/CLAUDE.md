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
`ind: 1` halves it, a High risk of bias halves it, an expression of
concern halves it, and a retracted study (or a title match not yet
dismissed) counts nothing and sorts last. The bar is the weighted share for, mixed and against; an
unjudged study counts nothing. The screen says the weights in one line. A gap
of 25 points or more between his confidence and the share for says which way
(never what to do about it; root, "never tell him what a behaviour did to a
number").

## Risk of bias (2026-12-17)

Tom, picking from the GitHub sweep: robvis's idea, not its code (it is R).
The published tool for each design: **RoB 2** for an RCT (5 domains),
**ROBIS** for a meta-analysis or review (4), **ROBINS-I** for anything else
(7). `toolOf(kind)` picks it. Kept on the paper as `rob: {t, v, why, by,
at}`, `v` one letter a domain, `L` low, `S` some concerns, `H` high, `?` no
information. Overall is High if any domain is High, Low only if every
domain is Low (RoB 2's rule; its "several Some concerns can make High" is a
judgement, left to whoever grades). A grade made with another tool than the
paper's kind now takes is ignored, not misread (`robOf`).

Graded by hand (study, More, Grade risk of bias) or by Claude: the prompt
names each study's tool and its domains in order, and a verdict line may
carry two more fields, the letters and one sentence on the domains not
Low. A count of letters that does not match the tool is dropped whole.
Claude is told to answer `?` where the abstract does not say, never to
guess Low. Per paper, not per belief: RoB 2 is strictly per outcome.

Shown: dots and the overall on the card (words in the fold, so it never
rests on colour alone), a bar over all the belief's studies on the
evidence card (grey is not graded), and each domain named with its level on
PRESENT's study slide.

## Retractions (2026-12-17)

`retractions.js` is Retraction Watch (the Crossref copy at
gitlab.com/crossref/retraction-watch-data, open since 2023) as
fingerprints: 167,545 of them from 74,766 notices, 1.47 MB, 1.06 MB
gzipped, loaded on idle after the first paint. Each retracted paper's DOI,
PubMed id and title (30+ letters once normalised) is hashed (cyrb53 cut to
42 bits, 7 characters) and kept with 2 characters: retraction or expression
of concern, and the month. The newest notice for a key wins; a
reinstatement clears it; corrections are left out. `hash` in index.html and
`cyrb53` in `retractions.py` must agree, and t4 checks four keys
byte for byte, Unicode included.

**Refresh it:** `py -3 review/retractions.py` (fetches about 69 MB from
GitLab) and commit the new `retractions.js`. Nothing is stored per paper:
the flag is worked out on every draw, so a newer file flags old papers.

A DOI or PubMed id match is RETRACTED; a title match alone is POSSIBLY
RETRACTED until Tom says it is or is not that paper (`retrYes`, `retrNo` on
the paper). Europe PMC's own "Retracted Publication" type or "Retraction
in" note, caught when a study is added, is kept as `epmcRetr` and counts
too. A 42-bit fingerprint gives roughly one false match in 25 million
lookups per key, which is why a match names what it matched on.

Checked 2026-12-17: none of the 42 bank studies is in Retraction Watch.
Retracted and close to his beliefs: Barbalho 2019 and 2021 (volume
ceilings), Soria-Gila 2015 (variable resistance meta-analysis), Hughes
2020 (estimating RIR).

## Abstracts before Claude

The bank's studies carry Claude's finding and no abstract, which is too
little to grade bias from. CHECK WITH CLAUDE first asks Europe PMC for each
study with no abstract by its exact title (`TITLE:"..."`), takes only a
result whose normalised title is the same, and fills only empty fields
(`abstract`, `pmid`, `doi`, `epmcRetr`, `cites`). Four at a time; a press
later asks only for those still missing. The same unwatched Europe PMC call
as FIND STUDIES.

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

## The bank graded (2026-12-19, 1.0.3)

Tom: "do all these for me". Claude read all 42 abstracts (Europe PMC by
exact title, three from OpenAlex that Europe PMC does not index), added
`pmid` and `doi` to 41 bank papers and a `rob` grade to all 42
(`by: 'claude'`, abstract only). Seven came out High: Refalo 2022
scoping review (no appraisal by design), Ko 2020 and Antonio 2021
(narrative), Kreider 2025 and Gonzalez 2026 (side effects as reported,
not as looked for), Robinson 2025 (failure groups could not train as
assigned), Letocart 2021 (young versus old not randomised). One Low:
Remer 2023. The rest Some concerns, mostly for what the abstract does
not say. Shares for after the halving: proximity 36 to 38, age 24 to
20 (against 48 to 51), protein 69 to 71, creatine 86 to 83. None of the
42 is in Retraction Watch by DOI or PubMed id. Verdicts and summaries
were left as they were: the abstracts did not change a direction.
**Not done:** grading against full texts. Before a slide, read the
methods of any study on it.

The session's network needed www.ebi.ac.uk and api.openalex.org allowed
(Tom approved both on 2026-12-19); node's fetch reaches them with
`NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt`.

## Argument system (2026-12-23, 1.0.4)

Tom: "This is meant to help me have a bulletproof argument system and for
content also." Everything below serves one use: stand up in front of a
hostile expert, or make a video, and say only what the evidence carries.

- **Narrower claims.** A belief with `of` is split from a broader one and
  drawn indented under it; the parent lists its children with their bars.
  A broad claim ("proximity is the key driver") cannot be tested whole;
  its parts can. More, Add a narrower claim.
- **Counted once.** A meta-analysis's `inc` names the studies here it
  pooled. A primary study inside a judged meta-analysis counts nothing
  (`x.inside`, faded, "Counted inside X"); a meta-analysis inside an
  overview is only badged. Without this the share for counted the same
  trial twice.
- **GRADE** (`cert`): High, Moderate, Low or Very low, where it started
  (High for randomised trials, Low for observational, and always Low for
  young-versus-old, since age is not randomised) and the five reasons to
  rate down, each 0, 1 or 2 with a sentence. Shown as a card and a PRESENT
  slide. Certainty is about the evidence, the bar is about direction; they
  are different questions.
- **Effect sizes** (`evid.es`, `belief.forest`): a forest plot per measure,
  diamonds for meta-analyses, squares for trials, a log axis for ratios. No
  pooled diamond: the meta-analyses share trials. Copied as printed, or
  worked out from printed means with the label saying so.
- **The case** (`case`): the position, the points that carry it, the
  objections a critic will raise with the answer to each (conceding what is
  true), and a 120 to 180 word script. `[[paper key]]` cites a study:
  "(Surname Year)" on screen, numbered [n] with a reference list in a copy.
  COPY offers the argument with references, the script, or the references.
- **Funding and conflicts** (`fund`, `coi`) on the study card and slide.
- **NEW studies.** Opening a belief (desktop, online, once a session) asks
  Europe PMC for meta-analyses, reviews and trials from the last 120 days
  that REVIEW does not hold, and offers them. Nothing is stored.
- **Retractions refresh themselves.** `.github/workflows/review-retractions.yml`
  runs `retractions.py` on the 2nd of each month and commits only when a
  notice changed.
- **Claude's paste** reads `CERTAINTY`, `POSITION`, `POINT`, `COUNTER`,
  `SCRIPT` and `ES` lines, and funding and conflicts as verdict fields 8
  and 9; one Undo for the lot.

The bank's third pass: 90 more studies through Europe PMC, 132 in all, 232
verdicts over 8 beliefs. Shares for: proximity 42 (38 studies, 15 counted
inside meta-analyses), 1 to 3 RIR is enough 50 (Moderate), far from failure
grows less 43 (Low), age decline negligible 30 against 42 (Low), older
adults still grow 75 (Moderate), equal gains 28 against 60 (Low), protein
57 (Moderate), creatine 77 (Moderate). Graded from full text where Europe
PMC had it (`rob.src`), else the abstract. Not done: full texts of the
paywalled trials (Pareja-Blanco 2017 and 2020, Lasevicius 2022, Kreider
2025); `inc` for Wu 2026, Robinson 2024, Vieira 2021, Silva 2026, Remer
2023. Watched in headless Chromium: t8 (23 checks), t4, t5 (updated for 31
creatine studies), phone 390 with no sideways scroll or words under 12px,
`_review.html`.

## An academic tool (2026-12-28, 1.0.6)

Tom, on the first build of the second tab: "wtf is 'gym lore'. Give me an
academic looking tool." REVIEW reads like a systematic review, in its look
and its words. **Never coin a name**: use the term the literature uses, or
Tom's own.

- **Look:** Blank page (a book face on white) is REVIEW's own theme, put on
  once per device in place of Block (`review.paper` in localStorage, beside
  the theme's own key); STYLE's choice stands after that. Sections are ruled
  and numbered, no boxes. Labels are sentence case.
- **MY CLAIMS and COMMON CLAIMS** each open on **Table 1, a summary of
  findings** (claim, studies, for / mixed / against, GRADE, conclusion).
  COMMON CLAIMS adds **Figure 1**: across, certainty; up, lean. A dot is
  never moved off its numbers, only its name is. A phone opens the first
  claim instead.
- **A claim's page:** a structured abstract (`absHTML`), then Direction of
  evidence, Certainty (GRADE), Synthesis, Effect sizes, Argument, Included
  studies. The studies are a table; a row opens the whole record
  (`openSt`, kept over a redraw).
- **Conclusions** (`verdictOf`) are worked out, never stored: lean is share
  for minus share against. 20 or more is Supported, -20 or less is
  Contradicted, each "Weakly" under Moderate certainty; between is Mixed; no
  judged study or no GRADE is Not assessed. Do not add a verdict field.
  Claude's one-word `grade` is no longer shown, so one claim never carries
  two verdicts.
- **A common claim is a belief with `common: {t, said, found}`**: short
  name, how it is usually said, the key finding. `claim` is worded so a
  study can test it. `ordered()` leaves them out; `commonKeys()` is only
  them. Claude's reply may carry `KEYFINDING ::`, which fills `found`.
- **PRESENT** in COMMON CLAIMS is Figure 1, then one abstract a claim;
  PRESENT THIS is one claim with everything under it.

The evidence: 120 new studies and 136 verdicts over 15 claims, 252 studies
in the bank. Each new paper's title matched its Europe PMC or OpenAlex
record by id, the numbers in each abstract-only finding were found in its
abstract, none is in Retraction Watch. Conclusions that day: Supported, creatine
works (Moderate). Contradicted, the 8 to 12 zone and every set to failure
(Moderate). Weakly supported, 20+ sets and progressive overload (Low), muscle memory
and growing in sleep (Very low). Mixed, 30 g cap, 1 g per pound,
cardio, the stretch (Low), mind-muscle (Very low). Weakly contradicted, the anabolic
window, eating every 2 to 3 hours, muscle confusion (Low).
**Know before a slide:** 20+ sets shows nothing against because the six
trials, three of them null, are counted inside Baz-Valle 2022 (mixed).
Most `inc` lists for the newer meta-analyses could not be read, so some
trials count twice. Steele 2026 is a preprint. Most grades are from
abstracts.

`plain()` stripped from any `<` to the next `>`, which cut "(P < 0.05 ..."
out of abstracts; it now strips real tags only (abstracts already saved on
a device keep the cut text).

Watched in headless Chromium: t10 (19 checks), t4, t5, t8 (updated for the
new layout), 1440, 1280 and 390 wide with no sideways scroll, `_review.html`
249 / 249. Not watched: WebKit, his screens.

## Search, pictures, plain words (2026-12-28, 1.0.7)

Tom, with a Menno Henselmans slide: "Give it a robust search function within
the database, I want to be able to drop images like this to auto
create/update entries, can you find the relevant study. Translate it for
laymen, put the caveats, and whatever else you can think of."

- **Search** (`find`, `drawSearch`; "/" or Ctrl K): every claim and study,
  over title, authors, year, finding, limitations, plain words, verdicts,
  arguments, funding and abstract. Every word must match; if no record holds
  them all, the ones holding most are shown and it says so. A word matches
  itself, the start of a longer one, or one slip away when nothing matches as
  typed ("Read hypertrohpy as hypertrophy"). `WORDS` joins a lifter's words
  to a paper's (biceps, elbow flexors). "Quotes" are a phrase, a minus leaves
  out, a DOI or PubMed id is a lookup. Filters: kind, design, direction, risk
  of bias, year. The index is rebuilt when `D` is. Add to `WORDS` when a
  plain word misses a study.
- **ADD STUDY, or drop or paste a picture anywhere** (`addStudy`): the words
  are read on the device by Tesseract (jsDelivr, about 7 MB, first use only;
  without it the box takes a DOI or title). `flatten` first sets each pixel
  against the average around it and enlarges: without it the reader missed
  the small grey DOI line on Tom's slide. `identify`: DOI, PubMed id, title,
  then "Wolf et al., 2025", then nearest words. Only an id, or a title the
  picture's words cover 85%, is taken; anything else is offered as a list.
  Europe PMC first for ids, OpenAlex first for titles, each the other's
  backup (Europe PMC gave 503s and 20 second title searches that day). The
  picture is never kept or sent.
- **An update fills empty fields only**; a finding, verdict or limitation is
  never overwritten. A claim is ticked for him only when it leads by 1.3
  (`suggest`: right 94% of the time over the bank's studies, one left out at
  a time). A new study is To judge until Claude's reply is pasted.
- **One study with Claude** (`studyPrompt`, `applyStudy`; also in a study's
  More menu): VERDICT per claim, STUDY, LIMITS, BIAS, MONEY, PLAIN, POST.
- **Plain words** (`paper.lay` `{did, found, means, cav, by, at}`) and **what
  a post said** (`paper.posts` `[{by, text, fit, why, at}]`, `fit` `yes`,
  `over` or `no`). On the record, copied with the caveats and reference, and
  a PRESENT slide after the study's own. More, "Ask Claude for plain words on
  every study" does a whole claim; PASTE VERDICTS reads its `PLAIN ::` lines.
  Only Sato 2026 has them so far.
- `kindOf` reads "randomly assigned" in an abstract as a randomised trial:
  Europe PMC tags a new paper only "Journal Article" for months.
- **Sato 2026** (PMID 43237337) is in the bank under the stretch: against,
  indirect (25 against 50 degrees, both near a straight elbow; nobody did a
  full rep). Net lean went from +7 to +1, still Mixed, Low. Graded from the
  abstract; the paper is paywalled.

Watched in headless Chromium with the real reader, real Europe PMC and
OpenAlex: t11 (Tom's own slide dropped, updated, then added as new, Claude's
reply applied), t12 (iPhone 13 size, four pictures at once, no network, no
reader), t4, t5, t8, t10, `_review.html`. **Not watched:** jsDelivr itself
(this session could not reach it, so its files came from npm), WebKit, a real
reply from Claude.

## Needs from the foundation

- `shared/io.js`, `signedOutBar`: it appends to `document.body` before the
  body exists when `cloud.js` answers fast, and throws "Cannot read
  properties of null (reading 'appendChild')" (3 of 84 loads, 2026-12-28).
  Wait for DOMContentLoaded when there is no body.

## Watched (2026-12-17, 1.0.2)

t4 and t5 in headless Chromium (31 checks): the fingerprints agree with
Python's; Barbalho 2019 found by DOI and by PubMed id (retracted Apr 2020);
Soria-Gila's retraction wins over its earlier correction; an unknown DOI
clear; no bank study flagged; a retracted study adds nothing, sorts last,
is counted in the list; a title match reads POSSIBLY and "a different
paper" clears it, keeping the row; RoB 2 offered for an RCT, saved,
halving the weight; ROBIS letters read from a pasted line and a wrong count
dropped; the prompt names tools and domains; FIND flags the retracted
result; Europe PMC's mark kept; PRESENT carries both; abstracts filled by
exact title only, the bank's finding and shortcomings kept, a second press
asks only for what is missing. Phone 390: no sideways scroll, no words
under 12px. `_review.html` 249 / 249. **Not watched:** the real Europe PMC
and Claude's real reply, as before.

## Watched (2026-12-11)

Headless Chromium, 1440x900 and 390x844: the bank draws (share for: proximity
36, age 24 with 48 against, protein 69, creatine 86 with 11 against), a FOR press and the confidence slider write rows, the
filter, a stand-in Europe PMC search adds a paper and an unjudged verdict,
the prompt builds, the paste parser reads verdicts, a summary and MISSING and
skips junk, PRESENT moves and leaves, no sideways scroll at 390.
`_review.html` 249 / 249 at 1280. **Not watched:** WebKit, the real Europe
PMC, Claude's real reply, his screens.
