STATUS strip.exe, FLOW

Changed: the strip also reads the day's `plan` rows (`Questions` in `native/Widget.cs`).
Why: `Flow.acts` finds a box's BLOCK block in the plan. The strip never had the plan, so a flow box pressed there ticked the box's bare name, and nothing in BLOCK showed as done.
Know: the strip reads `shared/flow.js` from the folder when it starts, so an old copy of the rules was not the cause and a rebuild without this line would not have fixed it. HOME's FLOW card in Main Menu.exe already reads the plan.
