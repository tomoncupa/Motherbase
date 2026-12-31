BLOCK 1.0.55, small asks
Changed: a routine has a Colour in its right-click menu (Day and Plan). `lane.color`; `laneCol`, `laneHue`, `planLaneMenu` in shared/block.js. Its head, Plan bar and Week name wear it, on the page and in Main Menu.exe (Block.cs, BlockPlan.cs, BlockWeek.cs).
Why: Tom wants routines told apart on a calendar seen from far out. Blocks already had colours.
Know: the published plan now carries `blocks[].lcolor`, which CALENDAR reads. '' on the lane row means none picked. The Windows side compiles; the exe is still to be rebuilt.
