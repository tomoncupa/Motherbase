# REVIEW, the diary

Build stories moved out of `review/CLAUDE.md` on 2026-12-28. The rules stay
there; read this only when working in that corner.

# 2026-12-23 to 2026-12-28, moved here 2026-12-29

## The bank's third pass (2026-12-23, 1.0.4)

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

## The common claims' evidence (2026-12-28, 1.0.6)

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

## Watched, 1.0.6

Watched in headless Chromium: t10 (19 checks), t4, t5, t8 (updated for the
new layout), 1440, 1280 and 390 wide with no sideways scroll, `_review.html`
249 / 249. Not watched: WebKit, his screens.

## `plain()`, 1.0.6

`plain()` stripped from any `<` to the next `>`, which cut "(P < 0.05 ..."
out of abstracts; it now strips real tags only (abstracts already saved on
a device keep the cut text).

## Sato 2026 added (1.0.7)

- **Sato 2026** (PMID 43237337) is in the bank under the stretch: against,
  indirect (25 against 50 degrees, both near a straight elbow; nobody did a
  full rep). Net lean went from +7 to +1, still Mixed, Low. Graded from the
  abstract; the paper is paywalled.

## Watched, 1.0.7

Watched in headless Chromium with the real reader, real Europe PMC and
OpenAlex: t11 (Tom's own slide dropped, updated, then added as new, Claude's
reply applied), t12 (iPhone 13 size, four pictures at once, no network, no
reader), t4, t5, t8, t10, `_review.html`. **Not watched:** jsDelivr itself
(this session could not reach it, so its files came from npm), WebKit, a real
reply from Claude.

## The bank's fifth pass, and what it corrected (1.0.8)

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

## Watched, 1.0.8

Watched in headless Chromium: t14 (a stand-in for the bridge with the same
messages as ClaudeBridge.cs, a real PDF, all three formats on all 30 claims,
practice to the tally, signed out, phone 390), t4, t5, t8, t10 to t13,
`_review.html`. **Not watched:** Main Menu.exe itself, a real reply from
Claude, his voice through SPEAK, jsDelivr, WebKit.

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

## Public copies, sixth pass (2026-12-29, 1.0.10)

All 201 studies graded from an abstract were looked up in OpenAlex and Europe
PMC by id and by exact title: 110 had a public copy listed. The weightiest of
the rest were searched on the web too (one found, Lacerda 2020, in the lead
author's thesis). 25 were read from the copy and regraded, so 136 of 312 are
now `src: 'full'`. They were read through a web reader that answers set
questions about the paper (allocation, blinding, losses, registration,
results, limits, money), not line by line. 77 more have a link but their
sites turn programs away; Tom's browser opens them. Four listed copies were
shut (two embargoed at Pablo de Olavide, one abstract page, one conference
abstract).

What the papers changed: Refalo 2024's ultrasound was not blinded; Hermann
2025 was concealed, blinded and registered; Robinson 2025's 0 to 3 RIR group
had its leg training changed mid-study; Chishti 2026 prints its figures, and
free weights did not beat machines on lean mass (p = 0.091), so its verdict
went from for to mixed; Rantila 2026 was randomised, so it is an RCT here.
No conclusion moved.

Later the same day Tom allowed PubMed Central for the cloud container, and the
21 studies held there were read the same way (1.0.11): 157 of 312 in full, 56
links left. Straight 2020 reports no quality rating of what it pooled; Esmarck
2001 was part paid for by the maker of the drink; Friedman 2012 had blood from 157 of 307 people by two years; Hudson
2017 analysed 41 of 58 and was food-board funded.
