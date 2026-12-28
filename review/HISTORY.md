# REVIEW, the diary

Build stories moved out of `review/CLAUDE.md` on 2026-12-28. The rules stay
there; read this only when working in that corner.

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
