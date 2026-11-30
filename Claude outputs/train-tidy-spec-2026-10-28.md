# TRAIN: Tidy movements, build spec (Tom approved the mockup, 2026-10-28: "Build. Include ALL the things we might want to clean and tidy up")

Plan of merges and groups for Tom's own log: `train-cleanup-2026-10-28.md` beside this file. Scope: his log only; DEFAULT_CATS for new logs and clients stay as they are.

## Where
TRAIN, exercise list `⋯` (beside Sort Into Groups, `train/index.html` ~line 11162) → **Tidy movements**. A screen through `TRAIN.show`. Works in `train/index.html?client=<pid>` too (COACH's LOG A SESSION; `CLIENT = Rec.client`, line 948), which is how Marc's log gets tidied.

## Layout (mockup approved)
Bar: TIDY MOVEMENTS, gold progress line, "N of M checked". Desk: list left (grouped by group, then name, green tick when checked, current row ringed gold), card right. Phone: card only, list in a sheet. Block tokens, 44px targets, shared UI parts only (UI.confirm, UI.undo, UI.menu, sheets).

## The card, for one movement
- Name (Chakra Petch), "201 sets · last 26 Oct 2026 · in Biceps".
- **Group** chips: every group he has, plus standard missing ones (Front Delts, Side Delts, Rear Delts, Quads, Hamstrings, Glutes, Calves) drawn muted with a +; picking one creates it (`TRAIN.addCat`, give a slot). Current marked "now", suggestion ringed gold "suggested".
- **Same movement?**: closest names across all groups (normalise DB=dumbbell, BB=barbell, SLDL/SLD=stiff legged deadlift, RDL=romanian deadlift, neutral=parallel grip, plural s, punctuation), each with MERGE IN (`TRAIN.mergeExercise(fromId,toId)`, line 7151, UI.undo). Search box for any other movement. Brand machines (LGNDRY, Precor, Hammer Strength, Life Fitness, KSYN, Technogym, MTG, Iron Tech, Nautilus, Body strong, Padel Club) are never suggested as the same as an unbranded one.
- **Type** when it looks wrong: `kind` is messy in his log (weight_reps 265, distance_time 8, wr 8, null 4, 0 1); normaliser at line ~7034. Offer weight and reps / time / distance where the name says so (Plank, Wall Sit, Hang, holds, cardio).
- `⋯` menu: Rename (fix typos, e.g. "Decline Chess Press", "Ring Dips.", "Iron Tech incline bench"), Delete (`TRAIN.deleteExercise`, confirm when it has sets), **Not a movement**: moves each set's text (name + weight x reps + its comment) into that day's session comment, then deletes the movement. For Marc's notes-as-movements.
- CHECKED, NEXT (gold): saves the group pick, stamps `tidy: <date>` on the exercise row by `TRAIN.patchRow`, moves on. BACK steps to the previous one. Keys on desk: Enter = checked, number keys pick a group.

## Queue order, needs-you first
1. Movements with no group (Tom: Rack Belt Squat points at a `quads` group that does not exist).
2. Looks like a note (Marc): digits/colons/"=" or no movement word, e.g. "6/22 Mark", "8:3 5:5", "K= 27", "Box 20", "Floor 40", "Holding", "Assessment", "Well Fed, 4pm Session", "Left Side Feels More Restricted", "Yellow KB", "With Vest", "Super Set", "Voluntary Set", "Stool 18", "Height At 9", "Incline 15", "ISO Left 15 15", "Flat", "DB", "Flies", "Yellow Blue". Marc has 192 movements, many in "Other".
3. Ones in Shoulders, Legs, Other, or a group the name contradicts (Leg Curl in Biceps, Assisted Chinup in Biceps, Reverse Curls in Biceps → Forearms; Marc: DB Lateral Raise in Back, Lat Raise in Back, Wide Grip Chest in Forearms).
4. Everything else, by group then name.
Unused (0 sets, 63 in Tom's log) get a DELETE shortcut on the card.

## Suggestion rules for groups (names)
Front Delts: press (not bench/chest/leg/JM), front raise, landmine press, arnold. Side Delts: lateral|lat raise|side raise|upright row. Rear Delts: rear|face pull|pull apart|reverse fly. Rotator cuff (external/internal rotation) → Prehab if he has it. Calves: calf. Glutes: hip thrust|glute|abduct|bridge. Hamstrings: sldl|stiff|romanian|rdl|leg curl|good morning|nordic|glute-ham. Quads: squat|leg press|leg extension|lunge|step up|wall sit|split squat. Reuse `TRAIN.SORT_RULES` (line 1358) where it already says this.

## Groups panel (top of screen or a tab)
Every group with its count; an empty one offers delete (Shoulders and Legs once emptied); rename; colour slot.

## Also found
- 43 of Tom's sets point at movements that no longer exist (`seed-dumbbell-curl` 12, `seed-overhead-tricep-extension` 12, no ex 7, `seed-hammer-curl` 6, `seed-leg-extension` 6). Check whether `foldSeeds`' spare map already shows them; if not, offer "Give these sets to Dumbbell Curl" etc.
- Routines and goals: none point at a missing movement.

## Added by Tom, same day
- **Time only, a new type.** `KIND_FIELDS.t = ['t']`, `KIND_NAMES.t = 'Time'`. For planks, holds, hangs, wall sits, mobility, cardio minutes. Every place that reads `fieldsOf` must cope with one field: set entry, set rows, records, graphs, history, comparisons, share picture, COACH-mode TRAIN. It goes in the type picker wherever the other six are offered, and in the tidy card's Type row.
- **P/Rehab** is a group. His own group named Prehab is renamed P/Rehab (keep its key `prehab`, change only the name). For a log without one, P/Rehab is offered as a + chip. Rotator cuff work suggests P/Rehab.
- **Cardio** stays a group; cardio names (run, walk, bike, cycling, row machine, elliptical, swim, incline walk, stair) suggest Cardio and the Time or Distance and time type.
- **Extra groups offered as + chips** (created only when picked): Traps (shrugs, Kelso shrug), Adductors (adduction), Lower Back (hyper extension, back extension, good morning when not hamstring-biased is a judgement: suggest Hamstrings for Good Morning), Neck, Mobility, Plyo (bounds, jumps, throws, box jump; Marc has a Plyo group).

## Done means
Bump TRAIN's mb-version, `_review.html` passes (desktop and phone width, `?cb=`), `tools/safari-check.py` passes, push main, client build and push, a line in `train/CLAUDE.md`, the story in `train/HISTORY.md`, `tom-context/projects/motherbase.md` updated. Then apply the cleanup plan to Tom's log with the new screen in his Chrome.
