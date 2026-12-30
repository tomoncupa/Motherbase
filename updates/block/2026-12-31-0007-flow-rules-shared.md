BLOCK, what Flow says and does moved into the shared file
Changed: `shared/block.js` holds Flow's words, lines, side panel, menus and presses (`flSay`, `flLines`, `fl...`, state in `FV`); `block/index.html` only draws them. `shared/_smoke.html` checks the chart's lines.
Why: Main Menu.exe draws Flow too, and two copies would drift.
Know: nothing looks or acts differently; 75 steps on the page matched the old one. A flow's own rules are still `shared/flow.js`.
