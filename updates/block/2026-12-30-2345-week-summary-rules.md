BLOCK 1.0.54, what Week and Summary say is in shared/block.js
Changed: `weekSay`, `everySay`, `habitsSay`, `gridSay`, `monthSay`, `sumSay` and the presses on them (`weekTick`, `setWeekday`, `turnOn`, `rhAddNew`, `rhSetOften`, `sumHalve`, `sumCut`, `countFrom`, `wipeLog`) moved from the page into `BlockBook`; the page draws from them. A history row's tooltip shows block names only; it used to print "Walk||Evening".
Why: Main Menu.exe draws both too and must say the same.
Know: 39 steps on both tabs draw the same page as before, that tooltip aside. Plan and Flow still work their own sums in the page.
