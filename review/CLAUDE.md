# REVIEW (CLAUDE.md)

Governs `review/` only. The root `CLAUDE.md` and `DOCTRINE.md` still apply.

`HISTORY.md` beside it is the diary.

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

In Main Menu.exe a press asks Claude straight from the page (1.0.8 below).
Anywhere else CHECK WITH CLAUDE copies a prompt (the belief, every study with its abstract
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
no FIND, CLAUDE, PASTE, EDIT or PRESENT (class `desk`). MAKE CONTENT and
PRACTISE are there. Not checked against
STANDARDS.md beyond the 44px targets that `_review.html` measures.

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

## Straight to Claude, content, practice (2026-12-28, 1.0.8)

Tom: "How else can we improve this?", then "Do all 6".

- **Claude from the page** (`runClaude`): Main Menu.exe's bridge
  (`desktop/ClaudeBridge.cs`, the CLAUDE panel's own) takes `ask` from any
  suite page, so no program changed. `files: null` (sending files replaces the
  panel's copy of his rows), and the words come back in the panel's chat as
  "REVIEW: ...". A fresh conversation is started only when that chat holds
  nothing of his own. One question at a time, STOP on every wait. Without the
  bridge (phone, browser, a client copy) `claudeOn()` is false and
  everything copies and pastes as before. ADD, CHECK WITH CLAUDE and plain
  words use it, a claim in dozens of studies (`claudeBatches`: the window
  stops an answer at 6 minutes), one Undo for the lot (`applyVerdicts`).
- **The whole paper** (`fullText`, `readPDF`): Europe PMC's open text, or a
  **PDF dropped on REVIEW** (pdf.js from jsDelivr, 60 pages, references cut,
  60,000 characters). Kept in memory only, never stored: it is the
  publisher's. A grade made with it is `rob.src: 'full'`. "See which" under
  Risk of bias, or More, Papers not read in full, lists what is still graded
  from an abstract, heaviest first, with a link to each.
- **MAKE CONTENT** (`contentText`): reel script, carousel or caption, built
  only from the claim's case, the key study's plain words, its caveats and the
  references; the hook follows the conclusion, so a draft cannot say more than
  the verdict. REWORD IT sends it to Claude. **Every number in the box is
  looked for in the claim's records** (`strays`) and one that is not there
  is named. A study's More menu has Copy as a post.
- **PRACTISE** (`rounds`): the objections on file, then the three heaviest
  studies on the other side that no objection names (the other side of a
  common claim he argues against is the studies for it). He answers; the
  answer on file, the studies and numbers his left out (`missed`), and with
  the bridge Claude's marking and a follow-up. SPEAK only in a browser that
  hears: WebView2 has no speech-to-text, so in Main Menu.exe the box says
  Windows key and H. Nothing is stored.
- **The bank's fifth pass:** plain words on every study; 28 more papers read
  in full (17 through Europe PMC, 11 through PMC's open dataset at
  `pmc-oa-opendata.s3.amazonaws.com/<PMCID>.1/<PMCID>.1.txt`); seven common
  claims (rest times, junk volume, deloads, soreness, free weights, fasted
  training, seed oils) with 59 new studies and 68 verdicts. 312 studies, 438
  verdicts, 30 claims, 111 graded from the full paper.
- **What reading them corrected** (in `find`, `why` and the cases): creatine,
  Gonzalez 2026 said no more side effects with dose, but gut complaints (OR
  2.58) and cramps (OR 3.31) were higher on creatine; it and Tsiaras 2026 went
  from for to mixed and creatine is safe went from 77 to 64 for, still
  Supported. ACSM 2026 on proximity went from against to mixed (it suggests 2
  to 3 reps short). Nedeltcheva 2010 is now indirect (dieters who did not
  lift), so growing in your sleep went from Weakly supported to Mixed. Brook
  2016's 3.5% in older men was not significant. Cheng 2024's total protein
  figure rests on about 30,000 people, not 148,051. PREVIEW (29315212) found
  no rise in filtration. da Silva's 3x7 group grew 2.1%, not 3.9%.
- **Known before a slide:** the one study for free weights on size (Zenodo,
  2026) names no authors and prints no figures, graded High. Soreness and junk
  volume are Very low. Remmert 2026 was read as an abstract.

Watched in headless Chromium: t14 (a stand-in for the bridge with the same
messages as ClaudeBridge.cs, a real PDF, all three formats on all 30 claims,
practice to the tally, signed out, phone 390), t4, t5, t8, t10 to t13,
`_review.html`. **Not watched:** Main Menu.exe itself, a real reply from
Claude, his voice through SPEAK, jsDelivr, WebKit.

## Needs from the foundation

- `shared/io.js`, `signedOutBar`: it appends to `document.body` before the
  body exists when `cloud.js` answers fast, and throws "Cannot read
  properties of null (reading 'appendChild')" (3 of 84 loads, 2026-12-28).
  Wait for DOMContentLoaded when there is no body.

