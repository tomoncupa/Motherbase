# CODEX

**Tom's Skool bracket database, played.** Every term in the database lives
under a bracket: [SKILLS], [STATS], [CONDITIONS], [TRAITS]. CODEX teaches the
two things worth knowing about each one: what it means, and which bracket it
belongs in.

**It belongs to Tom's SKOOL project** (Tom, 2026-12-30: "put codex under the
SKOOL project"), so work on it starts there, not in Main Menu. The code stays in
this folder because its address and his progress live here.

Governs `codex/` only.

## It is not a Motherbase app

Tom, 2026-10-13: *"We should make our glossary bank like an interactive game"*,
and when asked who plays it: *"Me only."* The glossary bank is the BRACKET
DATABASE in his Skool community.

It lives here on MATH GAMES's terms (read `mathgames/CLAUDE.md`, "It is not a
Motherbase app"), and they apply unchanged:

- **It loads nothing from `../shared`.** Every line is in `codex/index.html`.
- **It shares no data with the suite.** Its keys all start `cx.`.
- **It is not in the dock and not in the client build.** `tools/build-client.py`
  copies an allow-list, and `COPY_DIRS` does not name `codex`.
- **The root `CLAUDE.md` still governs how the work is done**: complete truth,
  testing in the browser, one commit per change, the version tag, push.

## The database, and what is Tom's

Tom pasted it on 2026-10-13:

| Bracket | Entries |
|---|---|
| [SKILLS] | Food Weighing, Nutrition Label Reading, Calorie Counting, Scale Tracking, Training, Cardio, Lifting, Weight Training, Progressive Overloading, Recovery, Calorie Banking, Fasting, Environment Design, Journaling, Volume Eating, Form Review |
| [STATS] | Weight, Height, Body Composition, Maintenance Calories, Personal Record, Sleep, Stress, Willpower, Dopamine, Satiety, Palatability |
| [CONDITIONS] | DOMS, Sleep Deprivation, Stressed, Hypothyroidism, PCOS, Lipedema, Calorie Deficit, Weight Loss, Dopamine Overload, Depression, Alzheimer's, Neurodegeneration |
| [TRAITS] | Empty. Populate as content development surfaces candidates. |

Added 2026-10-22 (1.0.4): eight terms his live Skool lessons already bracketed
but the list lacked. Claude proposed the brackets, Tom answered "Yes to all":
SKILLS Dopamine Calibration, Weighing-In; STATS Hormones, Neurotransmitters,
Protein, Learning Ability; CONDITIONS Lactose Intolerance, Mental Health. 47
entries in all. Scale Tracking lost its "Weighing in" alias so it cannot be
taken for Weighing-In. The master list for writers is
`tom-context/skool-brackets.md`.

**The names and brackets are his, verbatim. Every definition and every bracket
meaning built into the file is Claude's draft**, and the screen says so: a
DRAFT mark on each one and a banner counting them. His real definitions live on
his Skool pages (each term is a published page titled like `[Palatability]`),
which no tool in a cloud session can read.

**Skool's text never goes into this repo.** The repo is public and the Skool
community is paid. LIBRARY already set this line (`library/CLAUDE.md`: facts
public, page text left out). So Tom's own definitions arrive by LOAD (paste or
file) or EDIT, and live only in that browser, as `cx.term.<id>` rows. BACK UP
and RESTORE carry them between devices.

Candidates that are NOT in the database, from the writers' flags file on his PC
(`TM Brand/05 My Products/Skool Classroom Drafts/_All Flags (full detail).md`):
Glycogen, Plateau, Chronotype, Anthropometry, Decision Fatigue, Focus, Energy and
others. They stay out until Tom adds them. Do not add them for him.

The same flags file says some CONDITIONS come in Mild, Moderate and Severe
(DOMS, Dopamine Overload, Decision Fatigue). The game does not model severity
yet.

## The one job

**Know every entry in the database cold: its meaning, and its bracket.**

The brackets are a grammar, and the near twins are where it shows: Stress is a
STAT and Stressed is a CONDITION; Sleep and Sleep Deprivation; Weight and Weight
Loss; Dopamine and Dopamine Overload; Calorie Counting is a SKILL, Calorie
Deficit a CONDITION, Maintenance Calories a STAT. SORT exists for exactly that,
and it needs nothing but the names, so it is honest even while every definition
is a draft.

## Modes

- **QUEST**, the daily one. Spaced repetition in Leitner boxes,
  `INTERVAL = [0, 1, 3, 7, 16, 35, 80]` days. What is asked climbs with the box:
  pick the name for a definition (box 0 to 1), pick the definition for a name
  (2), type the name with the first letters shown (3), type it cold (4 and up).
  A new entry opens on a discover screen and comes back as a question two turns
  later. A miss comes back in the same round, up to twice, and only the first
  try is graded. Up to 20 reviews and `newPer` (default 5) new entries a quest,
  the new ones spread evenly through the reviews. An entry whose own definition
  names it (DOMS, PCOS, Hypothyroidism, Sleep in the drafts) is asked by name at
  box 2 instead, and its definition is never offered as a decoy, because a
  "which definition?" question would point straight at it.
- **SORT**, 30 seconds: file each name into its bracket. Personal best.
- **BLITZ**, 60 seconds: name or definition, from found entries only. Personal
  best. Opens at four found.
- **BOSS**, one per bracket: every entry with a definition, typed cold, 90% to
  clear (rounded up). Opens when all of them are KNOWN. A clear leaves a seal
  with its date, and losing a rematch never takes it away.

Timed modes change no schedule. A boss answer on a card that was not due counts
but does not push its schedule further out; a miss still sends it back.

## The codex

Every entry is a tile under its bracket: LOCKED, FOUND (seen), KNOWN (box 3
reached), MASTERED (box 5 reached, about four weeks of right answers at the
earliest). **Rank is drawn from `best`, the highest box ever reached, which only
goes up.** The box itself falls on a miss, and review timing reads the box. That
is the suite's "never remove earned progress" kept and the schedule kept honest
at once. A dot on a tile is a review due.

A locked tile's definition is hidden until a quest finds it, with "Show the
definition anyway" under it. Names are always visible: SORT shows them anyway.

## What it does NOT do

- **No XP, no points, no levels-as-tiers.** The ranks are how well one entry is
  known, not a score that accumulates.
- **No verdict on the person.** It reports right first time, bests and dates.
- **Nothing sent anywhere.** The only request is the Rajdhani font from Google
  Fonts; if it fails the system font takes over and nothing else changes.

## The streak

As MATH GAMES's: continues if he answered anything, a freeze every seventh day,
capped at three, spent silently on a missed day, never offered at the moment of
failure. The header shows what it is worth today. **A day with nothing to do is
not a missed day**: when the home screen says ALL CLEAR (nothing due, nothing
new), opening it keeps the streak, because showing up was all there was to do.
The final review's 40-day simulation found the streak breaking for someone who
cleared every quest.

## Data

`localStorage`, every key beginning `cx.`, one key per fact.

| Key | Holds |
|---|---|
| `cx.card.<id>` | `{box, best, due, seen, right, wrong, last}`, one entry's progress |
| `cx.term.<id>` | only what Tom changed about an entry: `{term, bracket, def, aka, at, del, ord}`. `del: true` hides it; a new entry is a row with no built-in behind it |
| `cx.bkt.<ID>` | `{means}`, a bracket meaning Tom loaded |
| `cx.day.<date>` | `{n, right}` |
| `cx.streak` | `{n, last, freeze, best}` |
| `cx.rec` | `{blitz, blitzAt, sort, sortAt, seals: {BRACKET: date}}` |
| `cx.set` | `{sound, buzz, typing, newPer, auto}` |

`<id>` is the slug of the name as first written, so progress follows a name
across an import and a rename keeps its history.

MATH GAMES's two rules hold here too: **change a row by merging into it**
(`DB.patch`), and **lay defaults under what is stored** (`card()`, `settings()`,
`rec()`, `streak()` all `Object.assign` a default first).

**RESTORE merges, newest wins per row, and nothing earned is lost**: a card
keeps the higher `best` and the earlier `seen`, a day the bigger count, records
the better score and every seal.

## LOAD

`parseDeck` reads whatever shape the paste is in: his own format (bracket
headings, names with commas, also `[SKILLS]: names` and `SKILLS: names`),
`Name: definition`, `**Name** - definition`, `Name [BRACKET]: definition`,
`Name | [BRACKET] | definition`, markdown tables, Skool pages, CSV/TSV (with a
header, quoted line breaks kept; or cells copied from a sheet), and JSON.

**The Skool page is the rule that settles most of it.** A title in brackets
(`[Palatability]`, `**[Palatability]**`, `[Palatability] [STATS]`, a markdown
link alone on its line) or a heading that is a name opens a PAGE. **A page ends
only at an explicit boundary**: a heading (one deeper than the page's own is a
sub-heading and stays inside), a bracket line, a table, or a new title alone on
its line. "[Name] — definition" starts a sibling page only straight after a page
opened the same way. Everything else is that page's text: bullets, numbered
steps, "Mild / Moderate / Severe", "Myth / Truth", "Related" lists, capitals
like SYMPTOMS, asides in brackets, a title in a list or after a label. **So
nothing inside a page can ever be read as another entry and overwrite it.**
That rule was bought on purpose (the final review found "1. Sleep: 7 to 9
hours." in a Recovery page replacing a stored Sleep definition), and its price
is stated: a `Name: def` list straight after a page joins that page's text
unless a bracket line sits above it, as his database's lists already do. The
preview shows it before SAVE, and UNDO takes it back.

**A page never takes the bracket of the section before it**: a bracket it does
not name is no bracket, so SAVE leaves an existing entry where it is. Only a
heading page under a bracket heading of a higher level inherits it, a
`Bracket: [STATS]` line in the page sets it (Notion), and a bracket line right
under a title with no text yet tags that title. A page's own text beats a
mention of the same name elsewhere, and the preview says which was kept.

Outside a page, a number range (`24 - 72`) is never a separator and comes back
as written; a line opens a new entry only when it reads as a name (Title Case,
an existing name, a bullet, bold or a tag) and is set apart, and label words
("Why it matters", "For example", "Mild", "Step 1", "Myth", "Symptoms") never
do. Bullets indented under an entry, or under a definition ending in a colon,
are its list. `Name (aka other name):` gives the entry an extra accepted
answer. Emoji and Google Docs glyphs count as bullets; a link becomes its text. A definition ending in a colon
takes the bullets under it as its list. The empty-TRAITS note is skipped in any
dress, and only that note: "Empty Calories" is an entry. A CODEX backup pasted
into LOAD is refused with a pointer to RESTORE.

`plan` matches a pasted name to an entry by id, then by a part of it
(`Personal Record (PR)`, `Height (cm)`, `A / B`), then by an alias, but only an
alias Tom gave himself or one within three letters of the entry's own name, so
a draft alias never pulls a different page onto an entry ("Strength Training"
is added, not poured into Weight Training). Every non-id match is shown in the
preview as `pasted → entry`. A name said twice keeps its first definition and
the preview says so. A deleted entry is brought back with only what was pasted.
SAVE re-reads the box first, only ever updates or adds, never deletes, never
touches progress, and UNDO puts back the exact rows.

A bracket is one of the four, or a new one declared in square brackets: a
heading `## [QUESTS]`, a line `[QUESTS]`, or a tag `[QUESTS]` right after a name
(a capitalised plural of five letters or more). A plain capitals heading
(`## NEAT`, `### DOMS`) is an entry, and plain capitals in text (SYMPTOMS) are
text. `[DOMS]` and `[PCOS]` are terms.

## Answers

Typed answers are compared after `norm`: case, accents, apostrophes,
punctuation and a leading article do not count. **The slack belongs to the
answer it is measured against**, not the entry: none for four letters or fewer
(so "x" is not "PR"), one up to eight, two beyond. A typo is forgiven only when
it is nearer this entry than any other; exactly as near to another ("Stresse"
between Stress and Stressed) is not graded at all and asks for the spelling
again. A forgiven typo shows how the answer is spelled, the alias he meant
included.

A definition is shown with the entry's own name and aliases blanked out, in one
pass, plurals, possessives, curly apostrophes and hyphens included, so
"Delayed onset muscle soreness: ..." does not give DOMS away. An entry whose own
definition names it is never asked as "which definition?", because the blank
would point at the answer; those are asked the other way round. Options in that
question are shown as written, never blanked.

## Interface

Built to the phone rules and good at a desk, like MATH GAMES. The look is NOTICE's
HUNTER System window: navy, one cyan for the live thing, cut corners and a faint
glow; each bracket has its own colour, and gold is kept for MASTERED and records.
Every colour is declared once, in `:root`. Back closes what is open. Desk keys:
1 to 4 pick, Enter goes forward (never "I don't know"), Escape closes or leaves.
iPhone only raises the keyboard inside a tap, so a typed question is never
reached by the auto-advance timer.

**A footer button ignores a press in the first 350 ms after it is drawn.** The
auto-advance swaps NEXT for the next question's I DON'T KNOW (or GOT IT) in the
same spot, and a thumb already on its way to NEXT would otherwise answer a
question nobody had read. Only the top layer can be reached: a sheet makes the
page and any round under it `inert`, takes focus, and hands it back on close.
One history entry covers everything open, and closes in the same tick share one
`history.back()`, which is what keeps ERASE and RESET (two sheets closing
together) from leaving the app with their UNDO.

A failed write is never reported as saved. `DB.ok` follows the last write,
`DB.fails` counts every failure (a round compares it with its start, so a lost
write is named on the result screen and a record or seal is not claimed when it
was not kept), and `DB.bad` holds the keys whose last write failed, so the home
banner comes and goes with the storage. An edit, a switch or a restore that was
refused says so.

## Testing

Driven in headless Chromium (Playwright from `/opt/node-tools`, Chromium at
`/opt/pw-browsers`) at 390x844 with touch, 360x640 and 1280x800. The record of
what was checked on the day it was built is in `codex/HISTORY.md`.

**Not tested, and it cannot be from here:** a real phone, and whether the
drafts say what Tom's Skool pages say. The drafts are the part most likely to be
wrong for his purposes, and the banner says so until he replaces them.
