TRAIN 1.0.119, session times, END SESSION, sending by itself
Changed: sets carry `at` (first tick) and `in` (first save); a session starts at its first set, ends on END SESSION, or at its last set if forgotten. A client who says yes sends after each session. The time card opens Time Session. Session 2's strip opens session 2 again (its number was overwritten in `sessionHead`).
Why: Tom asked for start and set times, an end to a session, and no more pressing Send To Coach.
Know: `reindex` names every set field; `at` and `in` were added there. LiftLog on GitHub also keeps a finish time per set. Tested with a stand-in clock and database in Chromium, not on a phone.
